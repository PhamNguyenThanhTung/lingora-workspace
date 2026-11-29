import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { planReviewSlots, IN_LESSON_REVIEW_LIMIT } from '../../src/app/learn/[contextId]/[lessonId]/in-lesson-review.ts';
import { createSessionSchema } from '../../src/server/srs/session-service.ts';

function assertValid(slots, exerciseCount, cardCount, label) {
  const expected = Math.max(0, Math.min(cardCount, IN_LESSON_REVIEW_LIMIT, exerciseCount - 1));
  assert.equal(slots.length, expected, `${label}: count`);
  assert.equal(new Set(slots).size, slots.length, `${label}: no duplicates`);
  for (let i = 0; i < slots.length; i++) {
    assert.ok(Number.isInteger(slots[i]) && slots[i] >= 0 && slots[i] <= exerciseCount - 2, `${label}: slot in range (never after the last question)`);
    if (i > 0) assert.ok(slots[i] > slots[i - 1], `${label}: sorted ascending`);
  }
}

test('planReviewSlots is deterministic for the same attempt id', () => {
  const id = randomUUID();
  assert.deepEqual(planReviewSlots(id, 10, 5), planReviewSlots(id, 10, 5));
});

test('planReviewSlots honours boundaries of exercise and card counts', () => {
  for (const exerciseCount of [0, 1, 2, 3, 10]) {
    for (const cardCount of [0, 3, 7]) {
      assertValid(planReviewSlots('attempt-x', exerciseCount, cardCount), exerciseCount, cardCount, `ex=${exerciseCount} cards=${cardCount}`);
    }
  }
  assert.deepEqual(planReviewSlots('a', 1, 5), [], 'a single question leaves no room for a review card');
  assert.deepEqual(planReviewSlots('a', 2, 5), [0], 'two questions allow one card, after the first');
  assert.equal(planReviewSlots('a', 10, 7).length, 5, 'capped at IN_LESSON_REVIEW_LIMIT');
});

test('planReviewSlots stays valid for 1000 random attempt ids', () => {
  for (let i = 0; i < 1000; i++) {
    const exerciseCount = 1 + (i % 12);
    const cardCount = i % 8;
    assertValid(planReviewSlots(randomUUID(), exerciseCount, cardCount), exerciseCount, cardCount, `#${i}`);
  }
});

test('createSessionSchema accepts skills and rejects unknown values', () => {
  assert.deepEqual(createSessionSchema.parse({ limit: 5, skills: ['MEANING'] }).skills, ['MEANING']);
  assert.equal(createSessionSchema.parse({ limit: 5 }).skills, undefined);
  assert.equal(createSessionSchema.safeParse({ skills: ['LISTENING'] }).success, false);
  assert.equal(createSessionSchema.safeParse({ skills: [] }).success, false);
  assert.equal(createSessionSchema.safeParse({ skills: ['MEANING'], extra: 1 }).success, false, 'still strict');
});
