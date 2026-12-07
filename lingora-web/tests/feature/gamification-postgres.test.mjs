import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../../lingora-admin/generated/product-client/index.js';
import { setLearnerPrismaForTest } from '../../src/server/db/index.ts';
import { validateOwnedDatabaseUrl } from '../../../scripts/test-guard-utils.mjs';
import { createPracticeFixture } from './harness/practice-db-fixture.mjs';
import {
  startPracticeAttempt,
  submitPracticeResponse,
  finalizePracticeAttempt,
} from '../../src/server/lessons/practice-service.ts';
import { createReviewSession, revealSessionCurrentItem, submitSessionReview } from '../../src/server/srs/index.ts';
import {
  getLearnerStreak,
  getTotalXp, getTotalGems,
  getDailyQuests,
  computeQualifyingLocalDate,
} from '../../src/server/gamification/service.ts';

describe('Real PostgreSQL: Sprint 4 Gamification, XP, and Achievements', () => {
  let db;
  let f;

  before(async () => {
    db = new PrismaClient({ datasourceUrl: validateOwnedDatabaseUrl().ownedUrl });
    f = await createPracticeFixture(db);
    setLearnerPrismaForTest(db);
  });

  after(async () => {
    setLearnerPrismaForTest(null);
    if (db) await db.$disconnect();
  });

  test('Real PostgreSQL: First completion awards +30 XP, daily quest +10 XP, achievements & safe replay', async () => {
    const attemptId = randomUUID();
    const startRes = await startPracticeAttempt(
      f.ctxA,
      f.lesson,
      { attemptId, expectedPublishedRevisionId: f.revision },
      f.learnerA
    );
    assert.equal(startRes.id, attemptId);

    // Answer the core exercise correctly
    await submitPracticeResponse(
      f.ctxA,
      f.lesson,
      attemptId,
      {
        operationKey: randomUUID(),
        lessonExerciseId: f.exerciseId,
        input: { optionId: 'opt-1' },
      },
      f.learnerA
    );

    const finalizeOp = randomUUID();
    const finalize = () => finalizePracticeAttempt(
      f.ctxA,
      f.lesson,
      attemptId,
      { operationKey: finalizeOp },
      f.learnerA
    );
    const [finRes, concurrentReplay] = await Promise.all([finalize(), finalize()]);
    assert.deepEqual(concurrentReplay, finRes);

    assert.equal(finRes.attempt.isCompleted, true);
    assert.equal(finRes.lessonXp, 30);
    assert.equal(finRes.questXp, 10); // LESSON_1 completed
    assert.equal(finRes.streak, 1);
    assert.equal(finRes.gems, 15); // 5 lesson + 5 daily quest + 5 perfect first-try
    assert.equal(finRes.firstTryAccuracy, 100);
    assert.equal(finRes.newlyEnrolledCount, 1);

    const earnedCodes = finRes.earnedAchievements.map(a => a.code);
    assert.ok(earnedCodes.includes('FIRST_LESSON'), 'Should earn FIRST_LESSON');
    assert.ok(earnedCodes.includes('PERFECT_PRACTICE'), 'Should earn PERFECT_PRACTICE');

    // Verify DB rows directly in PostgreSQL
    const xpRows = await db.xpEvent.findMany({ where: { learnerId: f.learnerA } });
    assert.equal(xpRows.length, 2); // 30 XP lesson + 10 XP daily quest
    const totalXp = await getTotalXp(db, f.learnerA);
    assert.equal(totalXp, 40);
    const gemRows = await db.gemEvent.findMany({ where: { learnerId: f.learnerA } });
    assert.equal(gemRows.length, 3);
    assert.equal(await getTotalGems(db, f.learnerA), 15);

    const achRows = await db.learnerAchievement.findMany({ where: { learnerId: f.learnerA } });
    assert.equal(achRows.length, 2);

    const srsCards = await db.srsCard.findMany({ where: { learnerId: f.learnerA } });
    assert.equal(srsCards.length, 1);
    assert.equal(srsCards[0].enrollmentSource, 'CORE_COMPLETION');

    // Replay idempotency: replaying same finalizeOp returns identical result without double-awarding
    const replayRes = await finalizePracticeAttempt(
      f.ctxA,
      f.lesson,
      attemptId,
      { operationKey: finalizeOp },
      f.learnerA
    );
    assert.equal(replayRes.lessonXp, 30);
    assert.equal(replayRes.questXp, 10);
    assert.equal(replayRes.streak, 1);
    assert.equal(replayRes.gems, 15, 'Replay returns the original gem receipt');
    assert.equal(await getTotalGems(db, f.learnerA), 15, 'No duplicate gems on replay');

    const xpRowsAfter = await db.xpEvent.findMany({ where: { learnerId: f.learnerA } });
    assert.equal(xpRowsAfter.length, 2, 'No duplicate XP events on replay');
  });

  test('Real PostgreSQL: Redo attempt awards 0 lesson XP, no duplicate FIRST_LESSON, and maintains streak', async () => {
    const redoAttemptId = randomUUID();
    await startPracticeAttempt(
      f.ctxA,
      f.lesson,
      { attemptId: redoAttemptId, expectedPublishedRevisionId: f.revision },
      f.learnerA
    );

    await submitPracticeResponse(
      f.ctxA,
      f.lesson,
      redoAttemptId,
      {
        operationKey: randomUUID(),
        lessonExerciseId: f.exerciseId,
        input: { optionId: 'opt-1' },
      },
      f.learnerA
    );

    const redoFin = await finalizePracticeAttempt(
      f.ctxA,
      f.lesson,
      redoAttemptId,
      { operationKey: randomUUID() },
      f.learnerA
    );

    assert.equal(redoFin.lessonXp, 0, 'Redo must yield 0 lesson XP');
    assert.equal(redoFin.gems, 0, 'Redo must yield 0 gems');
    assert.equal(await getTotalGems(db, f.learnerA), 15, 'Redo must not add gems');
    assert.equal(redoFin.newlyEnrolledCount, 0, 'No new cards enrolled on redo');
    const earnedCodes = redoFin.earnedAchievements.map(a => a.code);
    assert.ok(!earnedCodes.includes('FIRST_LESSON'), 'FIRST_LESSON must not be re-awarded');
  });

  test('Real PostgreSQL: Paused context retains SRS card and review awards +1 XP and updates streak', async () => {
    // Pause the context
    await db.learningContext.update({
      where: { id: f.ctxA },
      data: { status: 'PAUSED' },
    });

    const card = await db.srsCard.findFirst({
      where: { learnerId: f.learnerA },
    });
    assert.ok(card);

    // Make card due now
    await db.srsCard.update({
      where: { id: card.id },
      data: { dueAt: new Date(Date.now() - 60000) },
    });

    const session = await createReviewSession(f.learnerA, { limit: 5 }, db);
    await revealSessionCurrentItem(f.learnerA, session.sessionId, { cardId: card.id }, db);
    const operationKey = randomUUID();
    await submitSessionReview(
      f.learnerA,
      session.sessionId,
      { operationKey, cardId: card.id, rating: 'REMEMBERED' },
      db
    );
    const reviewRes = await db.srsReviewOperation.findUniqueOrThrow({
      where: { learnerId_operationKey: { learnerId: f.learnerA, operationKey } },
    });
    assert.equal(reviewRes.rating, 'REMEMBERED');

    // Verify +1 XP recorded in real PostgreSQL
    const srsXp = await db.xpEvent.findMany({
      where: { learnerId: f.learnerA, eventType: 'SRS_REVIEW' },
    });
    assert.equal(srsXp.length, 1);
    assert.equal(srsXp[0].xp, 1);

    // Resume context
    await db.learningContext.update({
      where: { id: f.ctxA },
      data: { status: 'ACTIVE' },
    });
  });

  test('Real PostgreSQL: streak SQL groups consecutive days into runs across lessons and reviews', async () => {
    // Clone learnerA's real SCHEDULE review onto past local dates: runs 2025-01-01..03 and 2025-01-05..09.
    const days = ['2025-01-01', '2025-01-02', '2025-01-03', '2025-01-05', '2025-01-06', '2025-01-07', '2025-01-08', '2025-01-09'];
    for (const day of days) {
      await db.$executeRaw`
        INSERT INTO app.srs_review_operations
          (card_id, learner_id, operation_key, kind, rating, skill, scheduler_version, session_key,
           prior_stage, prior_due_at, next_stage, prior_state, next_state, next_due_at, reviewed_at,
           qualifying_local_date, input_hash, session_response, scheduler_log)
        SELECT card_id, learner_id, gen_random_uuid(), kind, rating, skill, scheduler_version, gen_random_uuid(),
               prior_stage, prior_due_at, next_stage, prior_state, next_state, next_due_at, reviewed_at,
               ${day}::date, input_hash, session_response, scheduler_log
        FROM app.srs_review_operations
        WHERE learner_id = ${f.learnerA}::uuid AND kind = 'SCHEDULE'
        LIMIT 1`;
    }

    const onLastDay = await getLearnerStreak(db, f.learnerA, 'Asia/Ho_Chi_Minh', new Date('2025-01-09T05:00:00Z'));
    assert.equal(onLastDay.currentStreak, 5);
    assert.equal(onLastDay.todayCompleted, true);
    assert.equal(onLastDay.longestStreak, 5);
    assert.deepEqual(onLastDay.activeDays, days);

    const dayAfter = await getLearnerStreak(db, f.learnerA, 'Asia/Ho_Chi_Minh', new Date('2025-01-10T05:00:00Z'));
    assert.equal(dayAfter.currentStreak, 5);
    assert.equal(dayAfter.todayCompleted, false);

    const inGap = await getLearnerStreak(db, f.learnerA, 'Asia/Ho_Chi_Minh', new Date('2025-01-04T05:00:00Z'));
    assert.equal(inGap.currentStreak, 3);
    assert.equal(inGap.todayCompleted, false);

    const broken = await getLearnerStreak(db, f.learnerA, 'Asia/Ho_Chi_Minh', new Date('2025-01-12T05:00:00Z'));
    assert.equal(broken.currentStreak, 0);
    assert.equal(broken.longestStreak, 5);
  });

  test('Real PostgreSQL: Midnight boundary calculation across timezones (Asia/Ho_Chi_Minh and America/New_York)', () => {
    // 2026-11-13 16:59:59 UTC -> Asia/Ho_Chi_Minh (+7) = 23:59:59 on Nov 13
    const beforeMidnightUtc = new Date('2026-11-13T16:59:59.000Z');
    const b1 = computeQualifyingLocalDate(beforeMidnightUtc, 'Asia/Ho_Chi_Minh');
    assert.equal(b1.localDateStr, '2026-11-13');

    // 2026-11-13 17:00:00 UTC -> Asia/Ho_Chi_Minh (+7) = 00:00:00 on Nov 14
    const afterMidnightUtc = new Date('2026-11-13T17:00:00.000Z');
    const a1 = computeQualifyingLocalDate(afterMidnightUtc, 'Asia/Ho_Chi_Minh');
    assert.equal(a1.localDateStr, '2026-11-14');

    // America/New_York (EST, UTC-5): 2026-11-14 04:59:59 UTC = 23:59:59 Nov 13 EST
    const nyBefore = new Date('2026-11-14T04:59:59.000Z');
    const ny1 = computeQualifyingLocalDate(nyBefore, 'America/New_York');
    assert.equal(ny1.localDateStr, '2026-11-13');

    // 2026-11-14 05:00:00 UTC = 00:00:00 Nov 14 EST
    const nyAfter = new Date('2026-11-14T05:00:00.000Z');
    const ny2 = computeQualifyingLocalDate(nyAfter, 'America/New_York');
    assert.equal(ny2.localDateStr, '2026-11-14');
  });

  test('Real PostgreSQL: Transaction rollback on fault prevents partial gamification or completion writes', async () => {
    // Create attempt for learnerB
    const attemptId = randomUUID();
    await startPracticeAttempt(
      f.ctxB,
      f.lesson,
      { attemptId, expectedPublishedRevisionId: f.revision },
      f.learnerB
    );

    await submitPracticeResponse(
      f.ctxB,
      f.lesson,
      attemptId,
      {
        operationKey: randomUUID(),
        lessonExerciseId: f.exerciseId,
        input: { optionId: 'opt-1' },
      },
      f.learnerB
    );

    // Instrument client to inject failure before receipt creation
    const failingDb = new Proxy(db, {
      get(target, prop) {
        if (prop === '$transaction') {
          return async (fn, opts) => {
            return target.$transaction(async tx => {
              const txProxy = new Proxy(tx, {
                get(t, k) {
                  if (k === 'commandReceipt') {
                    return {
                      ...t.commandReceipt,
                      create: async () => {
                        throw new Error('Injected simulated database failure during receipt write');
                      },
                    };
                  }
                  return Reflect.get(t, k);
                },
              });
              return fn(txProxy);
            }, opts);
          };
        }
        return Reflect.get(target, prop);
      },
    });

    setLearnerPrismaForTest(failingDb);

    await assert.rejects(
      async () => {
        await finalizePracticeAttempt(
          f.ctxB,
          f.lesson,
          attemptId,
          { operationKey: randomUUID() },
          f.learnerB
        );
      },
      /Injected simulated database failure/
    );

    // Reset to real db
    setLearnerPrismaForTest(db);

    // Verify that NO partial rows were committed in PostgreSQL
    const completions = await db.lessonCompletion.findMany({ where: { contextId: f.ctxB } });
    assert.equal(completions.length, 0, 'No completions should be committed');

    const xpEvents = await db.xpEvent.findMany({ where: { learnerId: f.learnerB } });
    assert.equal(xpEvents.length, 0, 'No XP events should be committed on rollback');

    const achievements = await db.learnerAchievement.findMany({ where: { learnerId: f.learnerB } });
    assert.equal(achievements.length, 0, 'No achievements should be committed on rollback');

    const srsCards = await db.srsCard.findMany({ where: { learnerId: f.learnerB } });
    assert.equal(srsCards.length, 0, 'No SRS cards should be committed on rollback');

    const attempt = await db.lessonAttempt.findUnique({ where: { id: attemptId } });
    assert.equal(attempt.completedAt, null, 'Attempt must remain uncompleted');
  });
});
