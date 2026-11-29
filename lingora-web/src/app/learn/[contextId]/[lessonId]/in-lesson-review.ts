/** Max old SRS cards mixed into one lesson attempt. */
export const IN_LESSON_REVIEW_LIMIT = 5;

function fnv1a(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
  const rand = mulberry32(fnv1a(attemptId));
  const pool = Array.from({ length: available }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n).sort((a, b) => a - b);
}
