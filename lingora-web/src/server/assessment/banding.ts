import { ASSESSMENT_MASTERY_PERCENT, type AssessmentPurpose } from './dto.ts';

export interface GradedItem {
  levelId: string;
  levelPosition: number;
  weight: number;
  awarded: number;
}

export interface Banding {
  rawPoints: number;
  possiblePoints: number;
  scorePercent: number;
  passed: boolean | null;
  /** PLACEMENT only: first level (by position) the learner has not mastered. */
  recommendedLevelId: string | null;
}

const mastered = (awarded: number, possible: number) => possible > 0 && awarded * 100 >= possible * ASSESSMENT_MASTERY_PERCENT;

/**
 * Pure. LEVEL_UP passes when the weighted score is at least the mastery mark.
 * PLACEMENT scores each level the items belong to; the recommendation is the first level not mastered
 * (the highest level when all are mastered). With one level only, mastering it recommends `fallbackNextLevelId`.
 */
export function bandResult(
  purpose: AssessmentPurpose,
  items: readonly GradedItem[],
  fallbackNextLevelId: string | null = null,
): Banding {
  const rawPoints = items.reduce((sum, item) => sum + item.awarded, 0);
  const possiblePoints = items.reduce((sum, item) => sum + item.weight, 0);
  const scorePercent = possiblePoints > 0 ? Math.round((100 * rawPoints) / possiblePoints) : 0;
  if (purpose === 'LEVEL_UP') {
    return { rawPoints, possiblePoints, scorePercent, passed: mastered(rawPoints, possiblePoints), recommendedLevelId: null };
  }
  const levels = new Map<string, { position: number; awarded: number; possible: number }>();
  for (const item of items) {
    const level = levels.get(item.levelId) ?? { position: item.levelPosition, awarded: 0, possible: 0 };
    level.awarded += item.awarded;
    level.possible += item.weight;
    levels.set(item.levelId, level);
  }
  const ordered = [...levels.entries()].sort((a, b) => a[1].position - b[1].position);
  let recommendedLevelId: string | null = null;
  if (ordered.length === 1) {
    const [id, level] = ordered[0];
    recommendedLevelId = mastered(level.awarded, level.possible) && fallbackNextLevelId ? fallbackNextLevelId : id;
  } else if (ordered.length > 1) {
    recommendedLevelId = (ordered.find(([, level]) => !mastered(level.awarded, level.possible)) ?? ordered[ordered.length - 1])[0];
  }
  return { rawPoints, possiblePoints, scorePercent, passed: null, recommendedLevelId };
}
