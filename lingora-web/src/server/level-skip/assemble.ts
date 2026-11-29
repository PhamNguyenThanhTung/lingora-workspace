import { hashSeed, mulberry32, shuffled } from '../../lib/seeded-random.ts';
import { LEVEL_SKIP_ITEM_COUNT } from './dto.ts';

export const LEVEL_SKIP_EXERCISE_TYPES = ['MCQ', 'FILL_BLANK', 'REORDER', 'LISTENING', 'GRAMMAR'] as const;

export interface LevelSkipCandidate {
  exerciseId: string;
  unitId: string;
  lessonRevisionId: string;
}

export interface LevelSkipStoredItem {
  exerciseId: string;
  lessonRevisionId: string;
}

/**
 * Pure and deterministic: spreads the picks evenly over units (round-robin over units in the order given,
 * each unit's questions shuffled by the seed), then shuffles the final order with the same seed.
 */
export function pickLevelSkipItems(
  candidates: readonly LevelSkipCandidate[],
  seed: string,
  count: number = LEVEL_SKIP_ITEM_COUNT
): LevelSkipStoredItem[] {
  const rand = mulberry32(hashSeed(seed));
  const unitOrder: string[] = [];
  const byUnit = new Map<string, LevelSkipCandidate[]>();
  for (const candidate of candidates) {
    if (!byUnit.has(candidate.unitId)) {
      byUnit.set(candidate.unitId, []);
      unitOrder.push(candidate.unitId);
    }
    byUnit.get(candidate.unitId)!.push(candidate);
  }
  const queues = unitOrder.map(unitId => shuffled(byUnit.get(unitId)!, rand));
  const picked: LevelSkipCandidate[] = [];
  while (picked.length < count && queues.some(queue => queue.length > 0)) {
    for (const queue of queues) {
      if (picked.length >= count) break;
      const next = queue.shift();
      if (next) picked.push(next);
    }
  }
  return shuffled(picked, rand).map(({ exerciseId, lessonRevisionId }) => ({ exerciseId, lessonRevisionId }));
}
