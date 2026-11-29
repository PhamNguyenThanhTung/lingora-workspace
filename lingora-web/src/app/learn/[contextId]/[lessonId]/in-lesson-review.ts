import { hashSeed, mulberry32, shuffled } from '../../../../lib/seeded-random.ts';

/** Max old SRS cards mixed into one lesson attempt. */
export const IN_LESSON_REVIEW_LIMIT = 5;

/**
 * Picks where review cards appear. A slot `s` means "show a review card right after the learner
 * answered the lesson question at index `s` (0-based, first pass)". The first question is never a
 * review card, no two cards are adjacent, and the same `attemptId` always yields the same slots,
 * so reloading the page does not move them. Retries of wrong answers are not counted.
 */
export function planReviewSlots(attemptId: string, exerciseCount: number, cardCount: number): number[] {
  const available = Math.max(0, Math.floor(exerciseCount) - 1);
  const n = Math.max(0, Math.min(Math.floor(cardCount), IN_LESSON_REVIEW_LIMIT, available));
  if (n === 0) return [];
  const pool = shuffled(Array.from({ length: available }, (_, i) => i), mulberry32(hashSeed(attemptId)));
  return pool.slice(0, n).sort((a, b) => a - b);
}
