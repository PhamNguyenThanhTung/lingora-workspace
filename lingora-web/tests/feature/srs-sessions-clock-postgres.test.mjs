import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '../../../lingora-admin/generated/product-client/index.js';
import { setLearnerPrismaForTest } from '../../src/server/db/index.ts';
import {
  createReviewSession,
  revealSessionCurrentItem,
  submitSessionReview,
  SrsServiceError,
} from '../../src/server/srs/index.ts';
import { createPracticeFixture } from './harness/practice-db-fixture.mjs';

// Session (v2) coverage ported from the retired v1 token API: DB-clock boundaries, qualifying local date,
// same-key concurrency and replay for a disabled learner.

const url = process.env.SLICE11_TEST_DATABASE_URL;
assert.ok(url, 'Explicit owned loopback DB required (run via scripts/local-test-db.mjs)');
const parsed = new URL(url);
assert.ok(['127.0.0.1', 'localhost'].includes(parsed.hostname));
assert.equal(parsed.pathname, '/slice11_test');
assert.equal(process.env.SLICE11_TEST_DATABASE_OWNED, '1');

const db = new PrismaClient({ datasourceUrl: url, log: [] });
const otherDb = new PrismaClient({ datasourceUrl: url, log: [] });

let f;

before(async () => {
  await db.$connect();
  await otherDb.$connect();
});

after(async () => {
  setLearnerPrismaForTest(null);
  await Promise.all([db.$disconnect(), otherDb.$disconnect()]);
});

beforeEach(async () => {
  f = await createPracticeFixture(db);
  setLearnerPrismaForTest(db);
});

// Test-scoped Prisma wrapper intercepting only clock_timestamp() via parameterized Postgres SELECT $1::timestamptz AS ts
// Real row locks (FOR UPDATE), transactions, constraints, and persistence remain fully active.
function createInjectedClockDb(targetDb, fixedIsoTimestamp) {
  function wrapClient(client) {
    return new Proxy(client, {
      get(target, prop, receiver) {
        if (prop === '$queryRaw') {
          return async (strings, ...values) => {
            const sql = typeof strings === 'string' ? strings : strings.join('');
            if (sql.includes('clock_timestamp')) {
              // Parameterized PostgreSQL query returning the injected timestamp as timestamptz Date
              return target.$queryRaw`SELECT ${fixedIsoTimestamp}::timestamptz AS ts`;
            }
            return target.$queryRaw(strings, ...values);
          };
        }
        if (prop === '$transaction') {
          return async (fnOrArray, options) => {
            if (typeof fnOrArray === 'function') {
              return target.$transaction(async (tx) => {
                return fnOrArray(wrapClient(tx));
              }, options);
            }
            return target.$transaction(fnOrArray, options);
          };
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  }
  return wrapClient(targetDb);
}

// One card per learner+vocabulary: reuse it between steps instead of creating a duplicate.
async function createCard(dueAt, stage = 1) {
  const existing = await db.srsCard.findFirst({ where: { learnerId: f.learnerA, vocabularyId: f.vocabId } });
  if (existing) {
    return db.srsCard.update({ where: { id: existing.id }, data: { dueAt, stage, lastReviewedAt: null } });
  }
  return db.srsCard.create({
    data: {
      learnerId: f.learnerA,
      vocabularyId: f.vocabId,
      stage,
      dueAt,
      enrollmentSource: 'OPTIONAL_CHOICE',
      sourceLessonVocabularyId: f.vocabLinkId,
    },
  });
}

async function reviewWithClock(clockDb, cardId, rating = 'REMEMBERED') {
  const session = await createReviewSession(f.learnerA, { limit: 1 }, clockDb);
  await revealSessionCurrentItem(f.learnerA, session.sessionId, { cardId }, clockDb);
  const operationKey = randomUUID();
  await submitSessionReview(f.learnerA, session.sessionId, { operationKey, cardId, rating }, clockDb);
  return db.srsReviewOperation.findUniqueOrThrow({
    where: { learnerId_operationKey: { learnerId: f.learnerA, operationKey } },
  });
}

test('Injected clock: dueAt boundary (1ms in the future is not queued, exactly due is reviewable)', async () => {
  const now = new Date();
  now.setMilliseconds(0);
  const clockDb = createInjectedClockDb(db, now.toISOString());

  await createCard(new Date(now.getTime() + 1));
  const empty = await createReviewSession(f.learnerA, { limit: 5 }, clockDb);
  assert.equal(empty.progress.total, 0);
  assert.equal(empty.currentItem, null);

  const exact = await createCard(new Date(now.getTime()));
  const operation = await reviewWithClock(clockDb, exact.id);
  assert.equal(operation.cardId, exact.id);
  assert.equal((await db.srsCard.findUniqueOrThrow({ where: { id: exact.id } })).stage, 2);
});

test('Injected clock: qualifyingLocalDate at midnight boundaries and negative-offset timezones', async () => {
  const cases = [
    { tz: 'Asia/Ho_Chi_Minh', clock: '2026-11-06T16:59:59.999Z', date: '2026-11-06' },
    { tz: 'Asia/Ho_Chi_Minh', clock: '2026-11-06T17:00:00.000Z', date: '2026-11-07' },
    { tz: 'America/New_York', clock: '2026-11-06T03:00:00.000Z', date: '2026-11-05' },
  ];
  for (const c of cases) {
    await db.account.update({ where: { id: f.learnerA }, data: { timezone: c.tz } });
    const card = await createCard(new Date('2026-11-06T00:00:00.000Z'));
    const operation = await reviewWithClock(createInjectedClockDb(db, c.clock), card.id);
    assert.equal(operation.qualifyingLocalDate.toISOString(), `${c.date}T00:00:00.000Z`, `${c.tz} @ ${c.clock}`);
    assert.equal(operation.reviewedAt.toISOString(), c.clock);
    assert.equal(operation.nextDueAt - operation.reviewedAt, 3 * 86400000, 'stage 1 -> 2 is +3 days');
  }
});

test('Policy B through sessions: stage 5 caps at +30 days and FORGOTTEN resets to stage 1 (+1 day)', async () => {
  const clockDb = createInjectedClockDb(db, '2026-11-06T12:00:00.000Z');
  const remembered = await createCard(new Date('2026-11-01T00:00:00.000Z'), 5);
  const op1 = await reviewWithClock(clockDb, remembered.id, 'REMEMBERED');
  assert.equal(op1.nextStage, 5);
  assert.equal(op1.nextDueAt - op1.reviewedAt, 30 * 86400000);

  const forgotten = await createCard(new Date('2026-11-01T00:00:00.000Z'), 5); // same card, reset to stage 5
  const op2 = await reviewWithClock(clockDb, forgotten.id, 'FORGOTTEN');
  assert.equal(op2.nextStage, 1);
  assert.equal(op2.nextDueAt - op2.reviewedAt, 86400000);
});

test('Concurrent same-key reviews both succeed with one history row and one card update', async () => {
  const card = await createCard(new Date(Date.now() - 3600 * 1000));
  const session = await createReviewSession(f.learnerA, { limit: 1 }, db);
  await revealSessionCurrentItem(f.learnerA, session.sessionId, { cardId: card.id }, db);
  const input = { operationKey: randomUUID(), cardId: card.id, rating: 'REMEMBERED' };

  const [r1, r2] = await Promise.allSettled([
    submitSessionReview(f.learnerA, session.sessionId, input, db),
    submitSessionReview(f.learnerA, session.sessionId, input, otherDb),
  ]);
  assert.equal(r1.status, 'fulfilled', String(r1.reason));
  assert.equal(r2.status, 'fulfilled', String(r2.reason));
  assert.deepEqual(r1.value.progress, r2.value.progress);

  assert.equal(await db.srsReviewOperation.count({ where: { learnerId: f.learnerA, operationKey: input.operationKey } }), 1);
  const updated = await db.srsCard.findUniqueOrThrow({ where: { id: card.id } });
  assert.equal(updated.rowVersion, 2n);
  assert.equal(updated.stage, 2);
});

test('Concurrent different-key reviews of the same card yield one success and one stale/conflict error', async () => {
  const card = await createCard(new Date(Date.now() - 3600 * 1000));
  const session = await createReviewSession(f.learnerA, { limit: 1 }, db);
  await revealSessionCurrentItem(f.learnerA, session.sessionId, { cardId: card.id }, db);
  const make = () => ({ operationKey: randomUUID(), cardId: card.id, rating: 'REMEMBERED' });

  const results = await Promise.allSettled([
    submitSessionReview(f.learnerA, session.sessionId, make(), db),
    submitSessionReview(f.learnerA, session.sessionId, make(), otherDb),
  ]);
  const ok = results.filter((r) => r.status === 'fulfilled');
  const failed = results.filter((r) => r.status === 'rejected');
  assert.equal(ok.length, 1);
  assert.equal(failed.length, 1);
  assert.ok(failed[0].reason instanceof SrsServiceError);
  assert.equal(failed[0].reason.status, 409);
  assert.equal((await db.srsCard.findUniqueOrThrow({ where: { id: card.id } })).rowVersion, 2n);
});

test('Committed replay for a disabled learner is rejected with 403 ACCOUNT_INACTIVE', async () => {
  const card = await createCard(new Date(Date.now() - 3600 * 1000));
  const session = await createReviewSession(f.learnerA, { limit: 1 }, db);
  await revealSessionCurrentItem(f.learnerA, session.sessionId, { cardId: card.id }, db);
  const input = { operationKey: randomUUID(), cardId: card.id, rating: 'REMEMBERED' };
  await submitSessionReview(f.learnerA, session.sessionId, input, db);

  await db.account.update({ where: { id: f.learnerA }, data: { status: 'DISABLED' } });
  await assert.rejects(
    () => submitSessionReview(f.learnerA, session.sessionId, input, otherDb),
    (err) => err instanceof SrsServiceError && err.status === 403 && err.code === 'ACCOUNT_INACTIVE',
  );
  await db.account.update({ where: { id: f.learnerA }, data: { status: 'ACTIVE' } });
});
