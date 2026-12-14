import 'server-only';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Prisma, PrismaClient } from '../../../../lingora-admin/generated/product-client/index.js';
import { getLearnerPrisma } from '../db/index.ts';
import { computeQualifyingLocalDate, tryAwardLevelCompleted } from '../gamification/service.ts';
import { ACHIEVEMENTS } from '../gamification/metadata.ts';
import { normalizeStoredTimezone } from '../context/timezone.ts';
import { publicExercise } from '../lessons/content.ts';
import { gradePracticeExercise } from '../lessons/grader.ts';
import { LessonServiceError, isValidUuid } from '../lessons/dto.ts';
import { clock } from '../lessons/service.ts';
import { AssessmentError } from '../assessment/dto.ts';
import { resolveActiveVersion } from '../assessment/service.ts';
import { LEVEL_SKIP_EXERCISE_TYPES, pickLevelSkipItems, type LevelSkipCandidate, type LevelSkipStoredItem } from './assemble.ts';
import {
  LEVEL_SKIP_DAILY_LIMIT,
  LEVEL_SKIP_ITEM_COUNT,
  LEVEL_SKIP_MIN_ITEMS,
  LEVEL_SKIP_PASS_PERCENT,
  LEVEL_SKIP_XP,
  LevelSkipError,
  type LevelSkipAttemptDto,
  type LevelSkipEligibilityDto,
  type LevelSkipReason,
  type LevelSkipResultDto,
} from './dto.ts';

type Db = PrismaClient | Prisma.TransactionClient;

const contextSelect = {
  id: true,
  learnerId: true,
  status: true,
  courseId: true,
  rowVersion: true,
  workingLevelId: true,
  workingLevel: { select: { id: true, code: true, frameworkId: true, position: true } },
  course: { select: { curriculumGeneration: true, isActive: true } },
} as const;
type SkipContext = Prisma.LearningContextGetPayload<{ select: typeof contextSelect }>;

const responseBodySchema = z.object({ exerciseId: z.string(), input: z.record(z.string(), z.unknown()) }).strict();
const finalizeBodySchema = z.object({ submissionKey: z.string().refine(isValidUuid, 'submissionKey phải là UUID hợp lệ') }).strict();
const MAX_INPUT_BYTES = 4096;

function uuid(value: string): string {
  if (!isValidUuid(value)) throw new LevelSkipError(400, 'VALIDATION_ERROR', 'Mã định danh không hợp lệ.');
  return value.toLowerCase();
}

async function loadContext(db: Db, contextId: string, userId: string): Promise<SkipContext> {
  const context = await db.learningContext.findFirst({ where: { id: contextId, learnerId: userId }, select: contextSelect });
  if (!context) throw new LevelSkipError(404, 'NOT_FOUND', 'Lộ trình học không tồn tại.');
  return context;
}

async function loadTimezone(db: Db, userId: string): Promise<string> {
  const account = await db.account.findUnique({ where: { id: userId }, select: { timezone: true } });
  const tz = normalizeStoredTimezone(account?.timezone);
  if (!tz.ok) throw new LevelSkipError(400, 'INVALID_TIMEZONE', 'Múi giờ tài khoản không hợp lệ.');
  return tz.timezone;
}

async function nextLevelOf(db: Db, from: NonNullable<SkipContext['workingLevel']>) {
  const [next] = await db.level.findMany({
    where: { frameworkId: from.frameworkId, position: { gt: from.position } },
    orderBy: { position: 'asc' },
    take: 1,
    select: { id: true, code: true },
  });
  return next ?? null;
}

/** Required, published, auto-gradable core exercises of the learner's current level, with their unit. */
export async function loadSkipCandidates(db: Db, courseId: string, levelId: string): Promise<LevelSkipCandidate[]> {
  const lessons = await db.lesson.findMany({
    where: { isRequired: true, availability: 'AVAILABLE', unit: { courseId, levelId }, activeRevision: { status: 'PUBLISHED' } },
    select: { id: true, unitId: true, activeRevisionId: true },
    orderBy: [{ unit: { position: 'asc' } }, { position: 'asc' }, { id: 'asc' }],
  });
  const unitByRevision = new Map<string, string>();
  for (const lesson of lessons) if (lesson.activeRevisionId) unitByRevision.set(lesson.activeRevisionId, lesson.unitId);
  if (unitByRevision.size === 0) return [];
  const exercises = await db.lessonExercise.findMany({
    where: {
      lessonRevisionId: { in: [...unitByRevision.keys()] },
      isCore: true,
      item: { origin: 'PRACTICE' },
      itemRevision: { assessmentBlueprintId: null, type: { in: [...LEVEL_SKIP_EXERCISE_TYPES] }, gradingSecret: { isNot: null } },
    },
    select: { id: true, lessonRevisionId: true },
    orderBy: [{ lessonRevisionId: 'asc' }, { position: 'asc' }, { id: 'asc' }],
  });
  // Keep unit order stable (by the lesson query above), not by revision id.
  const unitRank = new Map<string, number>();
  lessons.forEach(lesson => { if (!unitRank.has(lesson.unitId)) unitRank.set(lesson.unitId, unitRank.size); });
  return exercises
    .map(ex => ({ exerciseId: ex.id, lessonRevisionId: ex.lessonRevisionId, unitId: unitByRevision.get(ex.lessonRevisionId)! }))
    .sort((a, b) => (unitRank.get(a.unitId)! - unitRank.get(b.unitId)!) || a.exerciseId.localeCompare(b.exerciseId));
}

async function computeEligibility(db: Db, context: SkipContext, userId: string, now: Date) {
  const from = context.workingLevel;
  const base = { source: 'AUTO' as const, passPercent: LEVEL_SKIP_PASS_PERCENT, fromLevel: from ? { id: from.id, code: from.code } : null };
  const open = await db.levelSkipAttempt.findFirst({ where: { contextId: context.id, finalizedAt: null }, select: { id: true } });
  const result = (reason: LevelSkipReason, extra: Partial<LevelSkipEligibilityDto> = {}) => ({
    dto: {
      canSkip: reason === 'OK', reason, toLevel: null, attemptsLeftToday: LEVEL_SKIP_DAILY_LIMIT, openAttemptId: open?.id ?? null, itemCount: 0,
      ...base, ...extra,
    } as LevelSkipEligibilityDto,
    next: null as { id: string; code: string } | null,
    candidates: [] as LevelSkipCandidate[],
  });

  if (context.status !== 'ACTIVE' || !context.course?.isActive) return result('CONTEXT_PAUSED');
  if (!from) return result('NO_NEXT_LEVEL');
  const next = await nextLevelOf(db, from);
  if (!next) return result('NO_NEXT_LEVEL');
  const toLevel = { id: next.id, code: next.code };
  const published = await db.lesson.count({
    where: { availability: 'AVAILABLE', unit: { courseId: context.courseId, levelId: next.id }, activeRevision: { status: 'PUBLISHED' } },
  });
  if (!published) return result('NEXT_LEVEL_EMPTY', { toLevel });
  const candidates = await loadSkipCandidates(db, context.courseId, from.id);
  const itemCount = Math.min(candidates.length, LEVEL_SKIP_ITEM_COUNT);
  if (candidates.length < LEVEL_SKIP_MIN_ITEMS) return result('NOT_ENOUGH_ITEMS', { toLevel, itemCount });
  const { localDate } = computeQualifyingLocalDate(now, await loadTimezone(db, userId));
  const used = await db.levelSkipAttempt.count({ where: { contextId: context.id, localDate, countsTowardLimit: true } });
  const attemptsLeftToday = Math.max(0, LEVEL_SKIP_DAILY_LIMIT - used);
  const dto = {
    canSkip: attemptsLeftToday > 0 || !!open,
    reason: (attemptsLeftToday > 0 || open ? 'OK' : 'DAILY_LIMIT') as LevelSkipReason,
    ...base, toLevel, attemptsLeftToday, openAttemptId: open?.id ?? null, itemCount,
  } as LevelSkipEligibilityDto;
  return { dto, next: toLevel, candidates };
}

export async function getEligibility(userId: string, contextId: string, db: Db = getLearnerPrisma()): Promise<LevelSkipEligibilityDto> {
  contextId = uuid(contextId);
  const context = await loadContext(db, contextId, userId);
  const authored = await authoredEligibility(db, context);
  if (authored) return authored;
  return (await computeEligibility(db, context, userId, await clock(db))).dto;
}

/** An Admin-published LEVEL_UP assessment for the learner's current level takes over from the auto-built test. */
async function authoredEligibility(db: Db, context: SkipContext): Promise<LevelSkipEligibilityDto | null> {
  const from = context.workingLevel;
  if (!from || context.status !== 'ACTIVE' || !context.course?.isActive) return null;
  const version = await resolveActiveVersion(db, context, 'LEVEL_UP').catch(err => {
    if (err instanceof AssessmentError) return null;
    throw err;
  });
  const snap = (version?.blueprintSnapshot ?? {}) as { target_level_id?: string | null; next_level_id?: string | null };
  if (!version || !snap.next_level_id || (snap.target_level_id && snap.target_level_id !== from.id)) return null;
  const [next, itemCount, open] = await Promise.all([
    db.level.findUnique({ where: { id: snap.next_level_id }, select: { id: true, code: true } }),
    db.assessmentVersionItem.count({ where: { assessmentVersionId: version.id } }),
    db.assessmentAttempt.findFirst({ where: { contextId: context.id, finalizedAt: null, assessmentVersion: { blueprint: { purpose: 'LEVEL_UP' } } }, select: { id: true } }),
  ]);
  if (!next || itemCount === 0) return null;
  return {
    source: 'AUTHORED', canSkip: true, reason: 'OK', passPercent: LEVEL_SKIP_PASS_PERCENT,
    fromLevel: { id: from.id, code: from.code }, toLevel: next, attemptsLeftToday: LEVEL_SKIP_DAILY_LIMIT,
    openAttemptId: open?.id ?? null, itemCount,
  };
}

type AttemptRow = Prisma.LevelSkipAttemptGetPayload<{ include: { fromLevel: { select: { id: true; code: true } }; toLevel: { select: { id: true; code: true } } } }>;
const attemptInclude = { fromLevel: { select: { id: true, code: true } }, toLevel: { select: { id: true, code: true } } } as const;

function storedItems(row: { items: unknown }): LevelSkipStoredItem[] {
  return Array.isArray(row.items) ? (row.items as LevelSkipStoredItem[]) : [];
}

async function toAttemptDto(db: Db, row: AttemptRow): Promise<LevelSkipAttemptDto> {
  const items = storedItems(row);
  const exercises = await db.lessonExercise.findMany({
    where: { id: { in: items.map(item => item.exerciseId) } },
    select: { id: true, itemId: true, itemRevisionId: true, position: true, isCore: true, itemRevision: { select: { type: true, schemaVersion: true, promptData: true } } },
  });
  const byId = new Map(exercises.map(ex => [ex.id, ex]));
  return {
    id: row.id,
    status: row.finalizedAt ? 'FINALIZED' : 'OPEN',
    fromLevel: row.fromLevel,
    toLevel: row.toLevel,
    // publicExercise re-parses the prompt with a strict allow-list, so no grading data can reach the client.
    items: items.map(item => {
      const ex = byId.get(item.exerciseId);
      if (!ex) throw new LevelSkipError(409, 'CONTENT_INCONSISTENT', 'Đề kiểm tra không còn khớp với nội dung.');
      const pub = publicExercise(ex);
      return { exerciseId: pub.id, type: pub.type, prompt: pub.promptData as unknown as Record<string, unknown> };
    }),
    responses: (row.responses && typeof row.responses === 'object' ? row.responses : {}) as Record<string, unknown>,
    startedAt: row.startedAt.toISOString(),
  };
}

async function lockContext(tx: Db, contextId: string) {
  await tx.$queryRaw`SELECT id::text FROM app.learning_contexts WHERE id = ${contextId}::uuid FOR UPDATE`;
}

export async function startAttempt(userId: string, contextId: string): Promise<{ attempt: LevelSkipAttemptDto; created: boolean }> {
  contextId = uuid(contextId);
  const db = getLearnerPrisma();
  const run = () => db.$transaction(async tx => {
    await lockContext(tx, contextId);
    const context = await loadContext(tx, contextId, userId);
    const open = await tx.levelSkipAttempt.findFirst({ where: { contextId, finalizedAt: null }, include: attemptInclude });
    if (open) return { attempt: await toAttemptDto(tx, open), created: false };

    const now = await clock(tx);
    const eligibility = await computeEligibility(tx, context, userId, now);
    const { dto } = eligibility;
    if (dto.reason === 'CONTEXT_PAUSED') throw new LevelSkipError(409, 'CONTEXT_PAUSED', 'Lộ trình học đang tạm dừng.');
    if (dto.reason === 'DAILY_LIMIT') throw new LevelSkipError(429, 'DAILY_LIMIT', 'Bạn đã hết lượt kiểm tra hôm nay.');
    if (!dto.canSkip || !eligibility.next || !context.workingLevel) throw new LevelSkipError(409, 'NOT_ELIGIBLE', 'Hiện chưa thể kiểm tra để lên trình độ tiếp theo.');

    const id = randomUUID();
    const items = pickLevelSkipItems(eligibility.candidates, id);
    const { localDate } = computeQualifyingLocalDate(now, await loadTimezone(tx, userId));
    const created = await tx.levelSkipAttempt.create({
      data: {
        id,
        contextId,
        fromLevelId: context.workingLevel.id,
        toLevelId: eligibility.next.id,
        items: items as unknown as Prisma.InputJsonValue,
        localDate,
        startedAt: now,
        curriculumGenerationAtStart: context.course.curriculumGeneration,
        contextRowVersionAtStart: context.rowVersion,
      },
      include: attemptInclude,
    });
    return { attempt: await toAttemptDto(tx, created), created: true };
  });
  try {
    return await run();
  } catch (err: any) {
    // Two parallel POSTs: the partial unique index lets only one create; the other returns that open attempt.
    if (err?.code === 'P2002') {
      const open = await db.levelSkipAttempt.findFirst({ where: { contextId, finalizedAt: null, context: { learnerId: userId } }, include: attemptInclude });
      if (open) return { attempt: await toAttemptDto(db, open), created: false };
    }
    throw err;
  }
}

async function ownedAttempt(db: Db, userId: string, contextId: string, attemptId: string): Promise<AttemptRow> {
  const row = await db.levelSkipAttempt.findFirst({
    where: { id: uuid(attemptId), contextId: uuid(contextId), context: { learnerId: userId } },
    include: attemptInclude,
  });
  if (!row) throw new LevelSkipError(404, 'NOT_FOUND', 'Lượt kiểm tra không tồn tại.');
  return row;
}

export async function getAttempt(userId: string, contextId: string, attemptId: string): Promise<LevelSkipAttemptDto> {
  const db = getLearnerPrisma();
  return toAttemptDto(db, await ownedAttempt(db, userId, contextId, attemptId));
}

export async function saveResponse(userId: string, contextId: string, attemptId: string, rawBody: unknown): Promise<{ saved: true; answeredCount: number }> {
  const parsed = responseBodySchema.safeParse(rawBody);
  if (!parsed.success) throw new LevelSkipError(400, 'VALIDATION_ERROR', 'Dữ liệu câu trả lời không hợp lệ.');
  if (JSON.stringify(parsed.data.input).length > MAX_INPUT_BYTES) throw new LevelSkipError(400, 'VALIDATION_ERROR', 'Câu trả lời quá dài.');
  const db = getLearnerPrisma();
  return db.$transaction(async tx => {
    await ownedAttempt(tx, userId, contextId, attemptId);
    await tx.$queryRaw`SELECT id::text FROM app.level_skip_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`;
    const row = await ownedAttempt(tx, userId, contextId, attemptId);
    if (row.finalizedAt) throw new LevelSkipError(409, 'ALREADY_FINALIZED', 'Lượt kiểm tra đã được nộp.');
    if (!storedItems(row).some(item => item.exerciseId === parsed.data.exerciseId)) {
      throw new LevelSkipError(400, 'VALIDATION_ERROR', 'Câu hỏi không thuộc đề kiểm tra này.');
    }
    const responses = { ...((row.responses as Record<string, unknown>) ?? {}), [parsed.data.exerciseId]: parsed.data.input };
    await tx.levelSkipAttempt.update({ where: { id: row.id }, data: { responses: responses as Prisma.InputJsonValue, rowVersion: { increment: 1 } } });
    return { saved: true as const, answeredCount: Object.keys(responses).length };
  });
}

async function gradeAttempt(db: Db, row: AttemptRow): Promise<{ scorePercent: number; perItem: Array<{ exerciseId: string; correct: boolean }> }> {
  const items = storedItems(row);
  const exercises = await db.lessonExercise.findMany({
    where: { id: { in: items.map(item => item.exerciseId) } },
    select: { id: true, itemRevision: { select: { type: true, promptData: true, gradingSecret: { select: { gradingData: true } } } } },
  });
  const byId = new Map(exercises.map(ex => [ex.id, ex]));
  const responses = (row.responses as Record<string, unknown>) ?? {};
  const perItem = items.map(item => {
    const ex = byId.get(item.exerciseId);
    const input = responses[item.exerciseId];
    let correct = false;
    if (ex?.itemRevision.gradingSecret && input !== undefined) {
      try {
        correct = gradePracticeExercise(ex.itemRevision.type, ex.itemRevision.promptData, ex.itemRevision.gradingSecret.gradingData, input).isCorrect;
      } catch (err) {
        if (!(err instanceof LessonServiceError)) throw err; // malformed input counts as wrong
      }
    }
    return { exerciseId: item.exerciseId, correct };
  });
  const right = perItem.filter(entry => entry.correct).length;
  return { scorePercent: perItem.length ? Math.round((100 * right) / perItem.length) : 0, perItem };
}

async function resultFromFinalized(db: Db, userId: string, row: AttemptRow): Promise<LevelSkipResultDto> {
  const { perItem } = await gradeAttempt(db, row);
  const passed = row.passed === true;
  let achievement: LevelSkipResultDto['achievement'] = null;
  if (passed) {
    const award = await db.learnerAchievement.findFirst({ where: { learnerId: userId, achievementCode: 'LEVEL_COMPLETED', sourceId: row.fromLevelId } });
    if (award) {
      const meta = ACHIEVEMENTS.LEVEL_COMPLETED;
      achievement = { code: meta.code, title: meta.title, description: meta.description, awardedAt: award.awardedAt.toISOString(), isUnlocked: true };
    }
  }
  return {
    attemptId: row.id,
    scorePercent: row.scorePercent ?? 0,
    passed,
    levelUp: passed ? { from: row.fromLevel, to: row.toLevel } : null,
    xpAwarded: passed ? LEVEL_SKIP_XP : 0,
    achievement,
    perItem,
  };
}

type FinalizeOutcome = { kind: 'result'; result: LevelSkipResultDto } | { kind: 'context-changed' };

export async function finalizeAttempt(userId: string, contextId: string, attemptId: string, rawBody: unknown): Promise<LevelSkipResultDto> {
  const parsed = finalizeBodySchema.safeParse(rawBody);
  if (!parsed.success) throw new LevelSkipError(400, 'VALIDATION_ERROR', 'submissionKey không hợp lệ.');
  const submissionKey = parsed.data.submissionKey.toLowerCase();
  contextId = uuid(contextId);
  attemptId = uuid(attemptId);
  const db = getLearnerPrisma();

  let outcome: FinalizeOutcome | null = null;
  for (let tries = 0; tries < 3 && !outcome; tries++) {
    try {
      outcome = await db.$transaction(async (tx): Promise<FinalizeOutcome> => {
        await lockContext(tx, contextId);
        await ownedAttempt(tx, userId, contextId, attemptId);
        await tx.$queryRaw`SELECT id::text FROM app.level_skip_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`;
        const row = await ownedAttempt(tx, userId, contextId, attemptId);

        if (row.finalizedAt) {
          if (row.submissionKey === submissionKey) return { kind: 'result', result: await resultFromFinalized(tx, userId, row) };
          throw new LevelSkipError(409, 'ALREADY_FINALIZED', 'Lượt kiểm tra đã được nộp.');
        }

        const context = await loadContext(tx, contextId, userId);
        const now = await clock(tx);
        const changed =
          context.status !== 'ACTIVE' ||
          context.course.curriculumGeneration !== row.curriculumGenerationAtStart ||
          context.workingLevelId !== row.fromLevelId;
        if (changed) {
          // Voided attempts do not count towards the daily limit.
          await tx.levelSkipAttempt.update({
            where: { id: row.id },
            data: { finalizedAt: now, passed: false, scorePercent: 0, countsTowardLimit: false, submissionKey, rowVersion: { increment: 1 } },
          });
          return { kind: 'context-changed' };
        }

        const { scorePercent, perItem } = await gradeAttempt(tx, row);
        const passed = scorePercent >= LEVEL_SKIP_PASS_PERCENT;
        let achievement: LevelSkipResultDto['achievement'] = null;
        let xpAwarded = 0;
        let levelUp: LevelSkipResultDto['levelUp'] = null;

        if (passed) {
          const moved = await tx.learningContext.updateMany({
            where: { id: contextId, learnerId: userId, status: 'ACTIVE', workingLevelId: row.fromLevelId },
            data: { workingLevelId: row.toLevelId, rowVersion: { increment: 1 } },
          });
          if (moved.count !== 1) {
            await tx.levelSkipAttempt.update({
              where: { id: row.id },
              data: { finalizedAt: now, passed: false, scorePercent: 0, countsTowardLimit: false, submissionKey, rowVersion: { increment: 1 } },
            });
            return { kind: 'context-changed' };
          }
          levelUp = { from: row.fromLevel, to: row.toLevel };
          const { localDateStr } = computeQualifyingLocalDate(now, await loadTimezone(tx, userId));
          const inserted = await tx.$executeRaw`
            INSERT INTO app.xp_events (learner_id, event_type, source_id, xp, local_date, created_at)
            VALUES (${userId}::uuid, 'LEVEL_SKIP', ${row.id}::uuid, ${LEVEL_SKIP_XP}, ${localDateStr}::date, ${now})
            ON CONFLICT (learner_id, event_type, source_id) DO NOTHING`;
          xpAwarded = Number(inserted) > 0 ? LEVEL_SKIP_XP : 0;
          achievement = await tryAwardLevelCompleted(tx, userId, row.fromLevelId, now);
        }

        await tx.levelSkipAttempt.update({
          where: { id: row.id },
          data: { finalizedAt: now, passed, scorePercent, submissionKey, rowVersion: { increment: 1 } },
        });
        return { kind: 'result', result: { attemptId: row.id, scorePercent, passed, levelUp, xpAwarded, achievement, perItem } };
      }, { isolationLevel: 'Serializable', timeout: 15000 });
    } catch (err: any) {
      if (err?.code === 'P2034' && tries < 2) continue;
      throw err;
    }
  }
  if (!outcome) throw new LevelSkipError(503, 'SERVICE_UNAVAILABLE', 'Dịch vụ bận, vui lòng thử lại.');
  if (outcome.kind === 'context-changed') {
    throw new LevelSkipError(409, 'CONTEXT_CHANGED', 'Lộ trình học đã thay đổi trong lúc làm bài. Lượt này không bị tính vào giới hạn ngày.');
  }
  return outcome.result;
}
