import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Prisma, PrismaClient } from '../../../../lingora-admin/generated/product-client/index.js';
import { Prisma as PrismaNs } from '../../../../lingora-admin/generated/product-client/index.js';
import { hashSeed, mulberry32, shuffled } from '../../lib/seeded-random.ts';
import { getLearnerPrisma } from '../db/index.ts';
import { computeQualifyingLocalDate, tryAwardLevelCompleted } from '../gamification/service.ts';
import { ACHIEVEMENTS } from '../gamification/metadata.ts';
import { normalizeStoredTimezone } from '../context/timezone.ts';
import { publicExercise } from '../lessons/content.ts';
import { gradePracticeExercise } from '../lessons/grader.ts';
import { LessonServiceError, isValidUuid } from '../lessons/dto.ts';
import { clock } from '../lessons/service.ts';
import { bandResult, type GradedItem } from './banding.ts';
import {
  ASSESSMENT_XP,
  AssessmentError,
  type AssessmentAttemptDto,
  type AssessmentPurpose,
  type AssessmentResultDto,
} from './dto.ts';

type Db = PrismaClient | Prisma.TransactionClient;

const startSchema = z.object({ contextId: z.string().refine(isValidUuid), purpose: z.enum(['PLACEMENT', 'LEVEL_UP']) }).strict();
const finalizeSchema = z.object({
  submissionKey: z.string().refine(isValidUuid, 'submissionKey phải là UUID hợp lệ'),
  responses: z.record(z.string(), z.record(z.string(), z.unknown())),
}).strict();
const MAX_BODY_BYTES = 64 * 1024;

const uuid = (value: string): string => {
  if (!isValidUuid(value)) throw new AssessmentError(400, 'VALIDATION_ERROR', 'Mã định danh không hợp lệ.');
  return value.toLowerCase();
};

interface Snapshot { purpose?: string; course_id?: string; target_level_id?: string | null; next_level_id?: string | null; config?: { shuffleItems?: boolean } }
const snapshotOf = (value: unknown): Snapshot => (value && typeof value === 'object' ? (value as Snapshot) : {});

const versionItemSelect = {
  id: true,
  position: true,
  weight: true,
  itemRevision: {
    select: {
      id: true,
      itemId: true,
      type: true,
      schemaVersion: true,
      promptData: true,
      gradingSecret: { select: { gradingData: true } },
      authoringLessonRevision: { select: { lesson: { select: { unit: { select: { levelId: true, level: { select: { id: true, code: true, position: true } } } } } } } },
    },
  },
} as const;

/** The one PUBLISHED + active version for a context's course and purpose; more than one is a content error. */
export async function resolveActiveVersion(db: Db, context: { courseId: string; workingLevelId: string | null }, purpose: AssessmentPurpose) {
  const versions = await db.assessmentVersion.findMany({
    where: { status: 'PUBLISHED', isActive: true, endedAt: null, blueprint: { courseId: context.courseId, purpose } },
    select: { id: true, blueprintSnapshot: true },
  });
  const usable = versions.filter(version => {
    const snap = snapshotOf(version.blueprintSnapshot);
    return purpose !== 'LEVEL_UP' || !snap.target_level_id || snap.target_level_id === context.workingLevelId;
  });
  if (usable.length > 1) throw new AssessmentError(503, 'AMBIGUOUS_VERSION', 'Có nhiều bài đánh giá đang hoạt động. Vui lòng thử lại sau.');
  return usable[0] ?? null;
}

async function loadContext(db: Db, contextId: string, userId: string) {
  const context = await db.learningContext.findFirst({
    where: { id: contextId, learnerId: userId },
    select: { id: true, status: true, courseId: true, rowVersion: true, workingLevelId: true, course: { select: { curriculumGeneration: true, isActive: true } } },
  });
  if (!context) throw new AssessmentError(404, 'NOT_FOUND', 'Lộ trình học không tồn tại.');
  return context;
}

async function lockContext(tx: Db, contextId: string) {
  await tx.$queryRaw`SELECT id::text FROM app.learning_contexts WHERE id = ${contextId}::uuid FOR UPDATE`;
}

async function loadItems(db: Db, versionId: string) {
  return db.assessmentVersionItem.findMany({ where: { assessmentVersionId: versionId }, orderBy: { position: 'asc' }, select: versionItemSelect });
}

async function toDto(db: Db, attempt: { id: string; assessmentVersionId: string; startedAt: Date; finalizedAt: Date | null }, snapshot: Snapshot): Promise<AssessmentAttemptDto> {
  const rows = await loadItems(db, attempt.assessmentVersionId);
  const ordered = snapshot.config?.shuffleItems ? shuffled(rows, mulberry32(hashSeed(attempt.id))) : rows;
  return {
    id: attempt.id,
    purpose: snapshot.purpose === 'PLACEMENT' ? 'PLACEMENT' : 'LEVEL_UP',
    status: attempt.finalizedAt ? 'FINALIZED' : 'OPEN',
    // publicExercise re-parses the prompt with a strict allow-list: grading data never reaches the client.
    items: ordered.map((row, index) => {
      const pub = publicExercise({ id: row.id, itemId: row.itemRevision.itemId, itemRevisionId: row.itemRevision.id, position: index + 1, isCore: true, itemRevision: row.itemRevision });
      return { itemId: row.id, position: index + 1, type: pub.type, prompt: pub.promptData as unknown as Record<string, unknown> };
    }),
    startedAt: attempt.startedAt.toISOString(),
  };
}

export async function startAssessmentAttempt(userId: string, rawBody: unknown): Promise<{ attempt: AssessmentAttemptDto; created: boolean }> {
  const parsed = startSchema.safeParse(rawBody);
  if (!parsed.success) throw new AssessmentError(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ.');
  const contextId = parsed.data.contextId.toLowerCase();
  const db = getLearnerPrisma();
  return db.$transaction(async tx => {
    await lockContext(tx, contextId);
    const context = await loadContext(tx, contextId, userId);
    if (context.status !== 'ACTIVE' || !context.course.isActive) throw new AssessmentError(409, 'CONTEXT_PAUSED', 'Lộ trình học đang tạm dừng.');
    const version = await resolveActiveVersion(tx, context, parsed.data.purpose);
    if (!version) throw new AssessmentError(404, 'NO_ACTIVE_ASSESSMENT', 'Chưa có bài đánh giá nào đang hoạt động.');
    const snapshot = snapshotOf(version.blueprintSnapshot);
    const open = await tx.assessmentAttempt.findFirst({
      where: { contextId, finalizedAt: null, assessmentVersion: { blueprint: { purpose: parsed.data.purpose } } },
      include: { assessmentVersion: { select: { blueprintSnapshot: true } } },
    });
    if (open) return { attempt: await toDto(tx, open, snapshotOf(open.assessmentVersion.blueprintSnapshot)), created: false };
    const now = await clock(tx);
    const created = await tx.assessmentAttempt.create({
      data: {
        id: randomUUID(), contextId, assessmentVersionId: version.id, startedAt: now,
        contextRowVersionAtStart: context.rowVersion, curriculumGenerationAtStart: context.course.curriculumGeneration,
      },
    });
    return { attempt: await toDto(tx, created, snapshot), created: true };
  });
}

export async function getAssessmentAttempt(userId: string, attemptId: string): Promise<AssessmentAttemptDto> {
  const db = getLearnerPrisma();
  const row = await db.assessmentAttempt.findFirst({
    where: { id: uuid(attemptId), context: { learnerId: userId } },
    include: { assessmentVersion: { select: { blueprintSnapshot: true } } },
  });
  if (!row) throw new AssessmentError(404, 'NOT_FOUND', 'Lượt đánh giá không tồn tại.');
  return toDto(db, row, snapshotOf(row.assessmentVersion.blueprintSnapshot));
}

/** Stable hash of the submitted answers: key order does not matter. */
export function hashSubmission(responses: Record<string, unknown>): string {
  const canon = (value: unknown): unknown =>
    Array.isArray(value) ? value.map(canon)
      : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canon((value as Record<string, unknown>)[key])]))
        : value;
  return createHash('sha256').update(JSON.stringify(canon(responses))).digest('hex');
}

async function loadTimezone(db: Db, userId: string): Promise<string> {
  const account = await db.account.findUnique({ where: { id: userId }, select: { timezone: true } });
  const tz = normalizeStoredTimezone(account?.timezone);
  if (!tz.ok) throw new AssessmentError(400, 'INVALID_TIMEZONE', 'Múi giờ tài khoản không hợp lệ.');
  return tz.timezone;
}

async function levelRef(db: Db, id: string | null) {
  return id ? db.level.findUnique({ where: { id }, select: { id: true, code: true } }) : null;
}

async function resultFromStored(db: Db, userId: string, attemptId: string): Promise<AssessmentResultDto> {
  const attempt = await db.assessmentAttempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: { result: true, responses: true, assessmentVersion: { select: { blueprintSnapshot: true } } },
  });
  const result = attempt.result;
  if (!result) throw new AssessmentError(409, 'NO_RESULT', 'Lượt đánh giá chưa có kết quả.');
  const snap = snapshotOf(attempt.assessmentVersion.blueprintSnapshot);
  const items = await loadItems(db, attempt.assessmentVersionId);
  const awarded = new Map(attempt.responses.map(r => [r.assessmentVersionItemId, Number(r.awardedPoints)]));
  const purpose = result.assessmentType as AssessmentPurpose;
  const passed = result.passed;
  let levelUp: AssessmentResultDto['levelUp'] = null;
  let achievement: AssessmentResultDto['achievement'] = null;
  if (purpose === 'LEVEL_UP' && passed && snap.target_level_id && snap.next_level_id) {
    levelUp = { from: (await levelRef(db, snap.target_level_id))!, to: (await levelRef(db, snap.next_level_id))! };
    const award = await db.learnerAchievement.findFirst({ where: { learnerId: userId, achievementCode: 'LEVEL_COMPLETED', sourceId: snap.target_level_id } });
    if (award) {
      const meta = ACHIEVEMENTS.LEVEL_COMPLETED;
      achievement = { code: meta.code, title: meta.title, description: meta.description, awardedAt: award.awardedAt.toISOString(), isUnlocked: true };
    }
  }
  const possible = Number(result.possiblePoints);
  return {
    attemptId, purpose,
    scorePercent: possible > 0 ? Math.round((100 * Number(result.rawPoints)) / possible) : 0,
    passed,
    recommendedLevel: await levelRef(db, result.recommendedLevelId),
    levelUp,
    xpAwarded: levelUp ? ASSESSMENT_XP : 0,
    achievement,
    perItem: items.map(item => ({ itemId: item.id, correct: (awarded.get(item.id) ?? 0) >= Number(item.weight) })),
  };
}

/** A context can be re-based by a placement only before any lesson is done, onto a level that has published lessons. */
async function placementTarget(tx: Db, contextId: string, levelId: string) {
  const context = await tx.learningContext.findUnique({
    where: { id: contextId },
    select: { id: true, courseId: true, workingLevelId: true, learningPlans: { where: { status: 'ACTIVE' }, select: { id: true, dailyGoalMinutes: true, recommendationSnapshot: true } } },
  });
  if (!context || !context.workingLevelId) return null;
  const [done, published] = await Promise.all([
    tx.lessonCompletion.count({ where: { contextId } }),
    tx.lesson.count({ where: { availability: 'AVAILABLE', unit: { courseId: context.courseId, levelId }, activeRevision: { status: 'PUBLISHED' } } }),
  ]);
  return done === 0 && published > 0 ? { levelId, courseId: context.courseId, plan: context.learningPlans[0] ?? null } : null;
}

async function applyPlacement(tx: Db, contextId: string, target: NonNullable<Awaited<ReturnType<typeof placementTarget>>>, resultId: string, now: Date) {
  await tx.learningContext.update({
    where: { id: contextId },
    data: {
      startSource: 'PLACEMENT', selectedStartLevelId: target.levelId, workingLevelId: target.levelId,
      selfReport: PrismaNs.JsonNull, startResultId: resultId, rowVersion: { increment: 1 }, updatedAt: now,
    },
  });
  if (!target.plan) return;
  await tx.learningPlan.update({ where: { id: target.plan.id }, data: { status: 'REPLACED', replacedAt: now } });
  const old = (target.plan.recommendationSnapshot ?? {}) as { normalizedPreferences?: unknown };
  await tx.learningPlan.create({
    data: {
      contextId, courseId: target.courseId, startLevelId: target.levelId, source: 'PLACEMENT', dailyGoalMinutes: target.plan.dailyGoalMinutes, status: 'ACTIVE', createdAt: now,
      recommendationSnapshot: { algorithmVersion: 1, normalizedPreferences: old.normalizedPreferences ?? null, recommendedLessonId: null, reasonCodes: ['PLACEMENT_RECOMMENDED_LEVEL'] } as Prisma.InputJsonValue,
    },
  });
}

/** Whether a published assessment exists for the context (and, for PLACEMENT, whether it can still re-base it). */
export async function getAssessmentAvailability(userId: string, contextId: string, purpose: AssessmentPurpose) {
  const db = getLearnerPrisma();
  const context = await loadContext(db, uuid(contextId), userId);
  if (context.status !== 'ACTIVE' || !context.course.isActive) return { available: false, openAttemptId: null };
  const version = await resolveActiveVersion(db, context, purpose).catch(() => null);
  if (!version) return { available: false, openAttemptId: null };
  if (purpose === 'PLACEMENT' && (await db.lessonCompletion.count({ where: { contextId: context.id } })) > 0) return { available: false, openAttemptId: null };
  const open = await db.assessmentAttempt.findFirst({ where: { contextId: context.id, finalizedAt: null, assessmentVersion: { blueprint: { purpose } } }, select: { id: true } });
  return { available: true, openAttemptId: open?.id ?? null };
}

type Outcome = { kind: 'result'; result: AssessmentResultDto } | { kind: 'context-changed' };

export async function finalizeAssessmentAttempt(userId: string, attemptId: string, rawBody: unknown): Promise<AssessmentResultDto> {
  if (JSON.stringify(rawBody ?? null).length > MAX_BODY_BYTES) throw new AssessmentError(400, 'VALIDATION_ERROR', 'Bài nộp quá lớn.');
  const parsed = finalizeSchema.safeParse(rawBody);
  if (!parsed.success) throw new AssessmentError(400, 'VALIDATION_ERROR', 'Dữ liệu bài nộp không hợp lệ.');
  const submissionKey = parsed.data.submissionKey.toLowerCase();
  const submissionHash = hashSubmission(parsed.data.responses);
  attemptId = uuid(attemptId);
  const db = getLearnerPrisma();

  let outcome: Outcome | null = null;
  for (let tries = 0; tries < 3 && !outcome; tries++) {
    try {
      outcome = await db.$transaction(async (tx): Promise<Outcome> => {
        const found = await tx.assessmentAttempt.findFirst({ where: { id: attemptId, context: { learnerId: userId } }, select: { contextId: true } });
        if (!found) throw new AssessmentError(404, 'NOT_FOUND', 'Lượt đánh giá không tồn tại.');
        const contextId = found.contextId;
        await lockContext(tx, contextId);
        await tx.$queryRaw`SELECT id::text FROM app.assessment_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`;
        const attempt = await tx.assessmentAttempt.findUniqueOrThrow({
          where: { id: attemptId },
          include: { assessmentVersion: { select: { blueprintSnapshot: true } } },
        });
        if (attempt.finalizedAt) {
          if (attempt.submissionKey === submissionKey && attempt.submissionHash === submissionHash) {
            return { kind: 'result', result: await resultFromStored(tx, userId, attemptId) };
          }
          throw new AssessmentError(409, 'ALREADY_FINALIZED', 'Lượt đánh giá đã được nộp.');
        }
        const context = await loadContext(tx, contextId, userId);
        const snap = snapshotOf(attempt.assessmentVersion.blueprintSnapshot);
        const purpose: AssessmentPurpose = snap.purpose === 'PLACEMENT' ? 'PLACEMENT' : 'LEVEL_UP';
        const now = await clock(tx);
        if (
          context.status !== 'ACTIVE' ||
          context.course.curriculumGeneration !== attempt.curriculumGenerationAtStart ||
          (purpose === 'LEVEL_UP' && snap.target_level_id && context.workingLevelId !== snap.target_level_id)
        ) {
          // Void the attempt (no result row) so the learner can start a fresh one.
          await tx.assessmentAttempt.update({
            where: { id: attemptId },
            data: { finalizedAt: now, submissionKey, submissionHash, rowVersion: { increment: 1 } },
          });
          return { kind: 'context-changed' };
        }

        const items = await loadItems(tx, attempt.assessmentVersionId);
        const itemIds = new Set(items.map(item => item.id));
        if (Object.keys(parsed.data.responses).some(id => !itemIds.has(id))) {
          throw new AssessmentError(400, 'VALIDATION_ERROR', 'Câu trả lời không thuộc bài đánh giá này.');
        }
        const graded: GradedItem[] = [];
        const rows: Array<{ item: (typeof items)[number]; awarded: number; input: Record<string, unknown> }> = [];
        for (const item of items) {
          const input = parsed.data.responses[item.id];
          const weight = Number(item.weight);
          let correct = false;
          if (input && item.itemRevision.gradingSecret) {
            try {
              correct = gradePracticeExercise(item.itemRevision.type, item.itemRevision.promptData, item.itemRevision.gradingSecret.gradingData, input).isCorrect;
            } catch (err) {
              if (!(err instanceof LessonServiceError)) throw err; // malformed input counts as wrong
            }
          }
          const level = item.itemRevision.authoringLessonRevision.lesson.unit.level;
          graded.push({ levelId: level.id, levelPosition: level.position, weight, awarded: correct ? weight : 0 });
          if (input) rows.push({ item, awarded: correct ? weight : 0, input });
        }
        const band = bandResult(purpose, graded, snap.next_level_id ?? null);
        if (band.possiblePoints <= 0) throw new AssessmentError(409, 'CONTENT_INCONSISTENT', 'Bài đánh giá không có điểm tối đa.');

        if (rows.length) {
          await tx.assessmentResponse.createMany({
            data: rows.map(row => ({ attemptId, assessmentVersionId: attempt.assessmentVersionId, assessmentVersionItemId: row.item.id, input: row.input as Prisma.InputJsonValue, awardedPoints: row.awarded, answeredAt: now })),
          });
        }
        await tx.assessmentAttempt.update({
          where: { id: attemptId },
          data: { finalizedAt: now, submissionKey, submissionHash, rowVersion: { increment: 1 } },
        });

        let xpAwarded = 0;
        let achievement: AssessmentResultDto['achievement'] = null;
        let levelUp: AssessmentResultDto['levelUp'] = null;
        let progressionAppliedAt: Date | null = null;
        if (purpose === 'LEVEL_UP' && band.passed && snap.target_level_id && snap.next_level_id) {
          const moved = await tx.learningContext.updateMany({
            where: { id: contextId, learnerId: userId, status: 'ACTIVE', workingLevelId: snap.target_level_id },
            data: { workingLevelId: snap.next_level_id, rowVersion: { increment: 1 } },
          });
          if (moved.count === 1) {
            progressionAppliedAt = now;
            levelUp = { from: (await levelRef(tx, snap.target_level_id))!, to: (await levelRef(tx, snap.next_level_id))! };
            const { localDateStr } = computeQualifyingLocalDate(now, await loadTimezone(tx, userId));
            const inserted = await tx.$executeRaw`
              INSERT INTO app.xp_events (learner_id, event_type, source_id, xp, local_date, created_at)
              VALUES (${userId}::uuid, 'LEVEL_SKIP', ${attemptId}::uuid, ${ASSESSMENT_XP}, ${localDateStr}::date, ${now})
              ON CONFLICT (learner_id, event_type, source_id) DO NOTHING`;
            xpAwarded = Number(inserted) > 0 ? ASSESSMENT_XP : 0;
            achievement = await tryAwardLevelCompleted(tx, userId, snap.target_level_id, now);
          }
        }
        // PLACEMENT re-bases a context that has no progress yet; with progress it only records the result.
        const placement = purpose === 'PLACEMENT' && band.recommendedLevelId ? await placementTarget(tx, contextId, band.recommendedLevelId) : null;
        if (placement) progressionAppliedAt = now;
        const createdResult = await tx.assessmentResult.create({
          data: {
            attemptId, rawPoints: band.rawPoints, possiblePoints: band.possiblePoints, passed: band.passed,
            recommendedLevelId: band.recommendedLevelId, assessmentType: purpose, deliveryMode: 'ONLINE',
            completedAt: now, progressionAppliedAt,
          },
        });
        if (placement) await applyPlacement(tx, contextId, placement, createdResult.id, now);
        return {
          kind: 'result',
          result: {
            attemptId, purpose, scorePercent: band.scorePercent, passed: band.passed,
            recommendedLevel: await levelRef(tx, band.recommendedLevelId), levelUp, xpAwarded, achievement,
            perItem: graded.map((g, i) => ({ itemId: items[i].id, correct: g.awarded >= g.weight })),
          },
        };
      }, { isolationLevel: 'Serializable', timeout: 15000 });
    } catch (err: any) {
      if (err?.code === 'P2034' && tries < 2) continue;
      throw err;
    }
  }
  if (!outcome) throw new AssessmentError(503, 'SERVICE_UNAVAILABLE', 'Dịch vụ bận, vui lòng thử lại.');
  if (outcome.kind === 'context-changed') throw new AssessmentError(409, 'CONTEXT_CHANGED', 'Lộ trình học đã thay đổi trong lúc làm bài. Hãy bắt đầu lại.');
  return outcome.result;
}
