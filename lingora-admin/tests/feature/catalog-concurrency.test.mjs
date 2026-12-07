import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

mock.module('server-only', { exports: {} });
const { matchesUpdatedAt, updatedAtWindow } = await import('../../src/server/catalog/concurrency.ts');
const { updateLanguage } = await import('../../src/server/languages/index.ts');
const { updateFramework } = await import('../../src/server/frameworks/index.ts');
const { updateLevel } = await import('../../src/server/levels/index.ts');
const { updateCourse } = await import('../../src/server/courses/index.ts');
const { updateUnit } = await import('../../src/server/units/index.ts');

const id = 'b27e83b9-0945-461b-90c1-43de495a79c3';
const parentId = '5650336e-550c-413d-b2a8-4afa2e4d9160';
const levelId = '0d6f2b51-7a3e-4c1d-9e0f-2a4b6c8d0e1f';
const seen = new Date('2026-12-07T10:00:00.123Z');
const seenIso = seen.toISOString();
const newer = new Date('2026-12-07T10:05:00.000Z');

test('token matches the millisecond the client saw, ignoring DB microseconds', () => {
  assert.equal(matchesUpdatedAt(seen, seenIso), true);
  assert.equal(matchesUpdatedAt('2026-12-07T10:00:00.123456+00:00', seenIso), true);
  assert.equal(matchesUpdatedAt(newer, seenIso), false);
  assert.equal(matchesUpdatedAt(null, seenIso), false);
  const window = updatedAtWindow(seenIso);
  assert.equal(window.lt.getTime() - window.gte.getTime(), 1);
});

test('language: stale token returns 409 without writing; fresh token filters the UPDATE', async () => {
  let updateArgs = null;
  const prisma = (stored) => ({
    language: {
      findUnique: async () => ({ id, code: 'en', names: { vi: 'Anh' }, isLearnable: true, isUiLocale: false, updatedAt: stored }),
      update: async (args) => { updateArgs = args; return { id, code: 'en', names: args.data.names, isLearnable: true, isUiLocale: false, updatedAt: newer }; },
    },
  });
  const body = { names: { vi: 'Tiếng Anh' }, isLearnable: true, isUiLocale: false, expectedUpdatedAt: seenIso };

  const stale = await updateLanguage(id, body, prisma(newer));
  assert.equal(stale.status, 409);
  assert.equal(stale.error.code, 'STALE_VERSION');
  assert.equal(updateArgs, null);

  const ok = await updateLanguage(id, body, prisma(seen));
  assert.equal(ok.status, 200);
  assert.deepEqual(updateArgs.where, { id, updatedAt: updatedAtWindow(seenIso) });
  assert.equal(ok.data.data.updatedAt, newer.toISOString());

  const bad = await updateLanguage(id, { ...body, expectedUpdatedAt: 'hôm qua' }, prisma(seen));
  assert.equal(bad.status, 400);
});

test('language: a concurrent write between read and UPDATE (P2025) is reported as 409', async () => {
  const prisma = {
    language: {
      findUnique: async () => ({ id, code: 'en', names: {}, isLearnable: true, isUiLocale: false, updatedAt: seen }),
      update: async () => { throw Object.assign(new Error('not found'), { code: 'P2025' }); },
    },
  };
  const res = await updateLanguage(id, { names: { vi: 'Anh' }, isLearnable: true, isUiLocale: false, expectedUpdatedAt: seenIso }, prisma);
  assert.equal(res.status, 409);
  assert.equal(res.error.code, 'STALE_VERSION');
});

test('framework: stale token returns 409', async () => {
  const prisma = {
    framework: {
      findUnique: async () => ({ id, code: 'CEFR', version: '2020', names: {}, updatedAt: newer, _count: { levels: 0 } }),
      update: async () => { throw new Error('must not write'); },
    },
  };
  const res = await updateFramework(id, { code: 'CEFR', version: '2020', names: { vi: 'Khung' }, expectedUpdatedAt: seenIso }, prisma);
  assert.equal(res.status, 409);
  assert.equal(res.error.code, 'STALE_VERSION');
});

test('level: stale token returns 409; a lost race on updateMany also returns 409', async () => {
  const prisma = (stored, count) => {
    const tx = {
      framework: { findUnique: async () => ({ id: parentId }) },
      level: {
        findFirst: async () => ({ id: levelId, frameworkId: parentId, code: 'A1', label: {}, position: 1, updatedAt: stored }),
        updateMany: async () => ({ count }),
      },
    };
    return { $transaction: async (fn) => fn(tx) };
  };
  const body = { code: 'A1', label: { vi: 'Sơ cấp' }, position: 1, expectedUpdatedAt: seenIso };
  assert.equal((await updateLevel(parentId, levelId, body, prisma(newer, 1))).status, 409);
  const raced = await updateLevel(parentId, levelId, body, prisma(seen, 0));
  assert.equal(raced.status, 409);
  assert.equal(raced.error.code, 'STALE_VERSION');
});

test('course: stale token (read under FOR UPDATE) returns 409 before any write', async () => {
  const tx = {
    $queryRaw: async () => [{ id, framework_id: parentId, language_id: parentId, curriculum_generation: 1n, row_version: 3n, is_active: true, updated_at: newer }],
    course: { update: async () => { throw new Error('must not write'); } },
  };
  const res = await updateCourse(id, {
    languageId: parentId, frameworkId: parentId, defaultStartLevelId: levelId, names: { vi: 'Khóa' }, isActive: true, expectedUpdatedAt: seenIso,
  }, { $transaction: async (fn) => fn(tx) });
  assert.equal(res.status, 409);
  assert.equal(res.error.code, 'STALE_VERSION');
});

test('unit: stale token returns 409 before any write', async () => {
  const tx = {
    $queryRaw: async () => [{ id: parentId, framework_id: parentId, curriculum_generation: 1n, row_version: 3n }],
    unit: {
      findFirst: async () => ({ id, levelId, code: 'U1', names: {}, position: 1, updatedAt: newer }),
      updateMany: async () => { throw new Error('must not write'); },
    },
  };
  const res = await updateUnit(parentId, id, { levelId, code: 'U1', names: { vi: 'Chương 1' }, position: 1, expectedUpdatedAt: seenIso }, { $transaction: async (fn) => fn(tx) });
  assert.equal(res.status, 409);
  assert.equal(res.error.code, 'STALE_VERSION');
});
