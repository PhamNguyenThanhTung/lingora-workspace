import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../../lingora-admin/generated/product-client/index.js';
import { validateOwnedDatabaseUrl } from '../../../scripts/test-guard-utils.mjs';
import { createPracticeFixture } from './harness/practice-db-fixture.mjs';
import { setLearnerPrismaForTest } from '../../src/server/db/index.ts';
import { startAssessmentAttempt, finalizeAssessmentAttempt, getAssessmentAvailability } from '../../src/server/assessment/service.ts';
import { ASSESSMENT_XP } from '../../src/server/assessment/dto.ts';
import { submitTeacherLesson } from '../../../lingora-admin/src/server/lessons/index.ts';

const db = new PrismaClient({ datasources: { db: { url: validateOwnedDatabaseUrl().ownedUrl } } });
after(async () => { setLearnerPrismaForTest(null); await db.$disconnect(); });

const rejectsWith = (promise, code) => assert.rejects(promise, err => err?.error?.code === code || err?.code === code);

/** Publishes an assessment version (2 MCQ items, opt-1 is correct) for the fixture's course via direct inserts. */
async function publishAssessment(f, purpose, { nextLevelId = null } = {}) {
  const targetLevelId = purpose === 'LEVEL_UP' ? f.level : null;
  const blueprint = await db.assessmentBlueprint.create({
    data: { createdBy: f.admin, languageId: f.lang, frameworkId: f.framework, courseId: f.course, purpose, targetLevelId, nextLevelId },
  });
  // Assessment items are authored on a new DRAFT revision of the lesson, which is then submitted (the published one is frozen).
  const draft = await db.lessonRevision.create({
    data: {
      lessonId: f.lesson, revisionNo: 2, assignmentId: f.assignment, creationAssignmentEpisodeId: f.episode, status: 'DRAFT',
      contentSchemaVersion: 0, title: { en: 'Assessment draft' }, contentBlocks: [{ type: 'paragraph', text: 'Assessment draft' }],
      createdBy: f.teacher, lastEditedBy: f.teacher,
    },
  });
  const itemRevisions = [];
  for (const position of [1, 2]) {
    const fingerprint = `assessment-${randomUUID()}`;
    const item = await db.itemIdentity.create({ data: { origin: 'ASSESSMENT', createdBy: f.teacher, exactFingerprint: fingerprint } });
    const revision = await db.itemRevision.create({
      data: {
        itemId: item.id, revisionNo: 1, type: 'MCQ', exactFingerprint: fingerprint, createdBy: f.teacher,
        promptData: { prompt: `Q${position}`, options: [{ id: 'opt-1', text: 'Right' }, { id: 'opt-2', text: 'Wrong' }] },
        creationAssignmentEpisodeId: f.episode, authoringLessonRevisionId: draft.id,
        assessmentBlueprintId: blueprint.id, blueprintGeneration: 1n,
      },
    });
    await db.itemGradingSecret.create({ data: { itemRevisionId: revision.id, gradingData: { correctOptionId: 'opt-1' } } });
    itemRevisions.push({ item, revision, position });
  }
  // Submitting needs at least one core practice exercise on the revision.
  const practiceFp = `practice-${randomUUID()}`;
  const practice = await db.itemIdentity.create({ data: { origin: 'PRACTICE', createdBy: f.teacher, exactFingerprint: practiceFp } });
  const practiceRev = await db.itemRevision.create({
    data: {
      itemId: practice.id, revisionNo: 1, type: 'MCQ', exactFingerprint: practiceFp, createdBy: f.teacher,
      promptData: { prompt: 'Practice', options: [{ id: 'opt-1', text: 'Right' }, { id: 'opt-2', text: 'Wrong' }] },
      creationAssignmentEpisodeId: f.episode, authoringLessonRevisionId: draft.id,
    },
  });
  await db.itemGradingSecret.create({ data: { itemRevisionId: practiceRev.id, gradingData: { correctOptionId: 'opt-1' } } });
  await db.lessonExercise.create({ data: { lessonRevisionId: draft.id, itemId: practice.id, itemRevisionId: practiceRev.id, position: 1, isCore: true } });
  const lesson = await db.lesson.findUniqueOrThrow({ where: { id: f.lesson } });
  const submitted = await submitTeacherLesson(f.teacher, f.lesson, { revisionId: draft.id, expectedLessonRowVersion: lesson.rowVersion.toString(), expectedRevisionRowVersion: '1' }, db);
  assert.equal(submitted.status, 200, JSON.stringify(submitted));
  await db.itemRevision.updateMany({ where: { authoringLessonRevisionId: draft.id, frozenAt: null }, data: { frozenAt: new Date() } }); // no-op when submit already froze them
  const review = await db.revisionReview.findFirstOrThrow({ where: { lessonRevisionId: draft.id, action: 'SUBMIT' } });
  const version = await db.assessmentVersion.create({
    data: {
      blueprintId: blueprint.id, versionNo: 1, blueprintGeneration: 1n, assemblyInputHash: randomUUID(),
      blueprintSnapshot: {
        blueprint_id: blueprint.id, blueprint_generation: 1, course_id: f.course, language_id: f.lang, framework_id: f.framework,
        purpose, schema_version: 1, coverage_catalog_generation: 1, config: {}, target_level_id: targetLevelId, next_level_id: nextLevelId,
      },
      status: 'PUBLISHED', isActive: true, approvedBy: f.admin, approvedAt: new Date(), publishedBy: f.admin, publishedAt: new Date(),
    },
  });
  const itemIds = [];
  for (const { item, revision, position } of itemRevisions) {
    const versionItem = await db.assessmentVersionItem.create({
      data: {
        assessmentVersionId: version.id, itemRevisionId: revision.id, itemId: item.id, sourceLessonRevisionId: draft.id,
        sourceSubmissionId: review.id, contributionAssignmentEpisodeId: review.assignmentEpisodeId, position, weight: 1,
      },
    });
    itemIds.push(versionItem.id);
  }
  return { blueprint, version, itemIds };
}

const answers = (itemIds, optionId) => Object.fromEntries(itemIds.map(id => [id, { optionId }]));
const start = (f, purpose) => startAssessmentAttempt(f.learnerA, { contextId: f.ctxA, purpose });
const finalize = (f, attemptId, responses, submissionKey = randomUUID()) =>
  finalizeAssessmentAttempt(f.learnerA, attemptId, { submissionKey, responses });

test('start: no active version is NO_ACTIVE_ASSESSMENT; with one it creates an attempt once and never leaks grading data', async () => {
  const f = await createPracticeFixture(db); setLearnerPrismaForTest(db);
  await rejectsWith(start(f, 'PLACEMENT'), 'NO_ACTIVE_ASSESSMENT');
  assert.deepEqual(await getAssessmentAvailability(f.learnerA, f.ctxA, 'PLACEMENT'), { available: false, openAttemptId: null });

  const { itemIds } = await publishAssessment(f, 'PLACEMENT');
  const first = await start(f, 'PLACEMENT');
  assert.equal(first.created, true);
  assert.deepEqual(first.attempt.items.map(item => item.itemId), itemIds);
  assert.ok(!JSON.stringify(first.attempt).includes('correctOptionId'), 'grading data must not reach the client');

  const again = await start(f, 'PLACEMENT');
  assert.equal(again.created, false);
  assert.equal(again.attempt.id, first.attempt.id);
  assert.deepEqual(await getAssessmentAvailability(f.learnerA, f.ctxA, 'PLACEMENT'), { available: true, openAttemptId: first.attempt.id });

  await assert.rejects(startAssessmentAttempt(f.learnerB, { contextId: f.ctxA, purpose: 'PLACEMENT' }), err => err?.error?.code === 'NOT_FOUND' || err?.code === 'NOT_FOUND');
});

test('PLACEMENT finalize records the result, re-bases the context with SQL NULL self_report, and replays idempotently', async () => {
  const f = await createPracticeFixture(db); setLearnerPrismaForTest(db);
  const { itemIds } = await publishAssessment(f, 'PLACEMENT');
  const { attempt } = await start(f, 'PLACEMENT');
  const before = await db.learningContext.findUnique({ where: { id: f.ctxA } });

  const key = randomUUID();
  const responses = answers(itemIds, 'opt-2'); // all wrong -> recommends the first level
  const result = await finalize(f, attempt.id, responses, key);
  assert.equal(result.purpose, 'PLACEMENT');
  assert.equal(result.scorePercent, 0);
  assert.equal(result.passed, null);
  assert.equal(result.recommendedLevel.id, f.level);
  assert.equal(result.xpAwarded, 0);

  const context = await db.learningContext.findUnique({ where: { id: f.ctxA } });
  const stored = await db.assessmentResult.findUniqueOrThrow({ where: { attemptId: attempt.id } });
  assert.equal(context.startSource, 'PLACEMENT');
  assert.equal(context.startResultId, stored.id);
  assert.equal(context.workingLevelId, f.level);
  assert.equal(context.rowVersion, before.rowVersion + 1n);
  const [row] = await db.$queryRaw`SELECT (self_report IS NULL) AS is_sql_null FROM app.learning_contexts WHERE id = ${f.ctxA}::uuid`;
  assert.equal(row.is_sql_null, true, 'self_report must be SQL NULL (JSON null violates learning_contexts_start_shape_check)');
  assert.ok(stored.progressionAppliedAt);

  const replay = await finalize(f, attempt.id, responses, key);
  assert.deepEqual(replay, result);
  assert.equal((await db.learningContext.findUnique({ where: { id: f.ctxA } })).rowVersion, context.rowVersion);
  await rejectsWith(finalize(f, attempt.id, answers(itemIds, 'opt-1'), key), 'ALREADY_FINALIZED');
  await rejectsWith(finalize(f, attempt.id, responses), 'ALREADY_FINALIZED');
  assert.equal(await db.assessmentResult.count({ where: { attemptId: attempt.id } }), 1);
});

test('LEVEL_UP pass moves the working level once, awards XP once, and a replay changes nothing', async () => {
  const f = await createPracticeFixture(db); setLearnerPrismaForTest(db);
  const next = await db.level.create({ data: { frameworkId: f.framework, code: 'A2', label: { en: 'Second' }, position: 2 } });
  const { itemIds } = await publishAssessment(f, 'LEVEL_UP', { nextLevelId: next.id });
  const { attempt } = await start(f, 'LEVEL_UP');

  const key = randomUUID();
  const responses = answers(itemIds, 'opt-1');
  const result = await finalize(f, attempt.id, responses, key);
  assert.equal(result.scorePercent, 100);
  assert.equal(result.passed, true);
  assert.equal(result.recommendedLevel, null);
  assert.equal(result.levelUp.from.id, f.level);
  assert.equal(result.levelUp.to.id, next.id);
  assert.equal(result.xpAwarded, ASSESSMENT_XP);
  assert.equal(result.achievement?.code, 'LEVEL_COMPLETED');

  const context = await db.learningContext.findUnique({ where: { id: f.ctxA } });
  assert.equal(context.workingLevelId, next.id);
  const xp = () => db.$queryRaw`SELECT count(*)::int AS n FROM app.xp_events WHERE learner_id = ${f.learnerA}::uuid AND event_type = 'LEVEL_SKIP' AND source_id = ${attempt.id}::uuid`;
  assert.equal((await xp())[0].n, 1);

  const replay = await finalize(f, attempt.id, responses, key);
  assert.equal(replay.levelUp.to.id, next.id);
  assert.equal((await xp())[0].n, 1, 'replay must not award XP twice');
  assert.equal((await db.learningContext.findUnique({ where: { id: f.ctxA } })).rowVersion, context.rowVersion);
});

test('LEVEL_UP below the pass mark does not move the learner', async () => {
  const f = await createPracticeFixture(db); setLearnerPrismaForTest(db);
  const next = await db.level.create({ data: { frameworkId: f.framework, code: 'A2', label: { en: 'Second' }, position: 2 } });
  const { itemIds } = await publishAssessment(f, 'LEVEL_UP', { nextLevelId: next.id });
  const { attempt } = await start(f, 'LEVEL_UP');
  const result = await finalize(f, attempt.id, { [itemIds[0]]: { optionId: 'opt-1' }, [itemIds[1]]: { optionId: 'opt-2' } });
  assert.equal(result.scorePercent, 50);
  assert.equal(result.passed, false);
  assert.equal(result.levelUp, null);
  assert.equal((await db.learningContext.findUnique({ where: { id: f.ctxA } })).workingLevelId, f.level);
});

test('finalize rejects foreign items and a context that changed mid-attempt voids the attempt (CONTEXT_CHANGED)', async () => {
  const f = await createPracticeFixture(db); setLearnerPrismaForTest(db);
  const { itemIds } = await publishAssessment(f, 'PLACEMENT');
  const { attempt } = await start(f, 'PLACEMENT');

  await rejectsWith(finalize(f, attempt.id, { [randomUUID()]: { optionId: 'opt-1' } }), 'VALIDATION_ERROR');
  await assert.rejects(finalizeAssessmentAttempt(f.learnerB, attempt.id, { submissionKey: randomUUID(), responses: answers(itemIds, 'opt-1') }), err => err?.error?.code === 'NOT_FOUND' || err?.code === 'NOT_FOUND');

  await db.learningContext.update({ where: { id: f.ctxA }, data: { status: 'PAUSED' } });
  await rejectsWith(finalize(f, attempt.id, answers(itemIds, 'opt-1')), 'CONTEXT_CHANGED');
  const voided = await db.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
  assert.ok(voided.finalizedAt, 'the attempt is closed');
  assert.equal(await db.assessmentResult.count({ where: { attemptId: attempt.id } }), 0, 'a voided attempt has no result');
  assert.equal((await db.learningContext.findUnique({ where: { id: f.ctxA } })).startSource, 'DEFAULT');

  await db.learningContext.update({ where: { id: f.ctxA }, data: { status: 'ACTIVE' } });
  const fresh = await start(f, 'PLACEMENT');
  assert.equal(fresh.created, true);
  assert.notEqual(fresh.attempt.id, attempt.id);
});
