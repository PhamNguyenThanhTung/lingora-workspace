import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandResult } from '../../src/server/assessment/banding.ts';
import { hashSubmission } from '../../src/server/assessment/service.ts';

const item = (levelId, levelPosition, awarded, weight = 1) => ({ levelId, levelPosition, weight, awarded });
const many = (levelId, pos, right, total) => Array.from({ length: total }, (_, i) => item(levelId, pos, i < right ? 1 : 0));

test('LEVEL_UP passes at exactly 80% of the weighted score', () => {
  const pass = bandResult('LEVEL_UP', [...many('n5', 1, 4, 5)]);
  assert.equal(pass.passed, true);
  assert.equal(pass.scorePercent, 80);
  assert.equal(pass.recommendedLevelId, null);
  assert.equal(bandResult('LEVEL_UP', many('n5', 1, 3, 5)).passed, false);
});

test('LEVEL_UP weights points, not item counts', () => {
  const r = bandResult('LEVEL_UP', [item('n5', 1, 0, 1), item('n5', 1, 4, 4)]);
  assert.equal(r.rawPoints, 4);
  assert.equal(r.possiblePoints, 5);
  assert.equal(r.passed, true);
});

test('PLACEMENT recommends the first level that is not mastered, never sets passed', () => {
  const items = [...many('n5', 1, 5, 5), ...many('n4', 2, 4, 5), ...many('n3', 3, 1, 5)];
  const r = bandResult('PLACEMENT', items);
  assert.equal(r.passed, null);
  assert.equal(r.recommendedLevelId, 'n3');
  const early = bandResult('PLACEMENT', [...many('n5', 1, 2, 5), ...many('n4', 2, 5, 5)]);
  assert.equal(early.recommendedLevelId, 'n5', 'a failed lower level wins over a mastered higher one');
});

test('PLACEMENT with every level mastered recommends the highest one', () => {
  assert.equal(bandResult('PLACEMENT', [...many('n5', 1, 5, 5), ...many('n4', 2, 5, 5)]).recommendedLevelId, 'n4');
});

test('PLACEMENT with a single level falls back to one cut score', () => {
  assert.equal(bandResult('PLACEMENT', many('n5', 1, 5, 5), 'n4').recommendedLevelId, 'n4');
  assert.equal(bandResult('PLACEMENT', many('n5', 1, 2, 5), 'n4').recommendedLevelId, 'n5');
  assert.equal(bandResult('PLACEMENT', many('n5', 1, 5, 5), null).recommendedLevelId, 'n5');
});

test('submission hash ignores key order but not content', () => {
  assert.equal(hashSubmission({ a: { x: 1, y: 2 }, b: { z: 3 } }), hashSubmission({ b: { z: 3 }, a: { y: 2, x: 1 } }));
  assert.notEqual(hashSubmission({ a: { x: 1 } }), hashSubmission({ a: { x: 2 } }));
});
