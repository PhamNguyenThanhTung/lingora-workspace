import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickLevelSkipItems } from '../../src/server/level-skip/assemble.ts';
import { publicExercise } from '../../src/server/lessons/content.ts';
import { hashSeed, mulberry32, shuffled } from '../../src/lib/seeded-random.ts';

function candidates(perUnit) {
  const out = [];
  perUnit.forEach((n, u) => { for (let i = 0; i < n; i++) out.push({ exerciseId: `ex-${u}-${i}`, unitId: `unit-${u}`, lessonRevisionId: `rev-${u}` }); });
  return out;
}
const unitOf = id => id.split('-')[1];

test('level skip assembly: 30 items, spread evenly over units', () => {
  const picked = pickLevelSkipItems(candidates([20, 20, 20]), 'attempt-1');
  assert.equal(picked.length, 30);
  const counts = {};
  for (const item of picked) counts[unitOf(item.exerciseId)] = (counts[unitOf(item.exerciseId)] ?? 0) + 1;
  assert.deepEqual(Object.values(counts), [10, 10, 10]);
  assert.equal(new Set(picked.map(item => item.exerciseId)).size, 30, 'no duplicates');
});

test('level skip assembly: small units are used up, the rest comes from larger ones', () => {
  const picked = pickLevelSkipItems(candidates([2, 40]), 'attempt-2');
  assert.equal(picked.length, 30);
  assert.equal(picked.filter(item => unitOf(item.exerciseId) === '0').length, 2);
});

test('level skip assembly: deterministic per seed, different across seeds, never more than available', () => {
  const pool = candidates([15, 15, 15]);
  assert.deepEqual(pickLevelSkipItems(pool, 'same'), pickLevelSkipItems(pool, 'same'));
  assert.notDeepEqual(pickLevelSkipItems(pool, 'a'), pickLevelSkipItems(pool, 'b'));
  assert.equal(pickLevelSkipItems(candidates([3]), 'x').length, 3);
  assert.equal(pickLevelSkipItems([], 'x').length, 0);
});

test('seeded random helpers are stable', () => {
  assert.equal(hashSeed('abc'), hashSeed('abc'));
  const a = shuffled([1, 2, 3, 4, 5, 6], mulberry32(hashSeed('s')));
  const b = shuffled([1, 2, 3, 4, 5, 6], mulberry32(hashSeed('s')));
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), [1, 2, 3, 4, 5, 6]);
});

function keysDeep(value, acc = []) {
  if (Array.isArray(value)) value.forEach(v => keysDeep(v, acc));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { acc.push(k); keysDeep(v, acc); }
  return acc;
}

test('level skip item DTO never exposes grading data', () => {
  const dto = publicExercise({
    id: 'e1', itemId: 'i1', itemRevisionId: 'r1', position: 1, isCore: true,
    itemRevision: {
      type: 'MCQ', schemaVersion: 1,
      promptData: { prompt: 'Chọn', options: [{ id: 'a', text: 'A', isCorrect: true }, { id: 'b', text: 'B' }], correctOptionId: 'a', answer: 'A', gradingData: { x: 1 } },
    },
  });
  const keys = keysDeep(dto.promptData);
  for (const forbidden of ['correctOptionId', 'answer', 'gradingData', 'isCorrect', 'correct']) {
    assert.ok(!keys.includes(forbidden), `leaked ${forbidden}`);
  }
});
