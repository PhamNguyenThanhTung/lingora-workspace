import type { LevelUpDto } from '../context/level-progression.ts';
import type { AchievementDto } from '../gamification/dto.ts';

export const LEVEL_SKIP_ITEM_COUNT = 30;
export const LEVEL_SKIP_MIN_ITEMS = 20;
export const LEVEL_SKIP_PASS_PERCENT = 80;
export const LEVEL_SKIP_DAILY_LIMIT = 3;
export const LEVEL_SKIP_XP = 20;

export type LevelSkipReason =
  | 'OK'
  | 'NO_NEXT_LEVEL'
  | 'NEXT_LEVEL_EMPTY'
  | 'NOT_ENOUGH_ITEMS'
  | 'DAILY_LIMIT'
  | 'CONTEXT_PAUSED';

export interface LevelRefDto { id: string; code: string }

export interface LevelSkipEligibilityDto {
  /** AUTHORED: an Admin-published LEVEL_UP assessment is used; AUTO: built from the level's own exercises. */
  source: 'AUTO' | 'AUTHORED';
  canSkip: boolean;
  reason: LevelSkipReason;
  fromLevel: LevelRefDto | null;
  toLevel: LevelRefDto | null;
  attemptsLeftToday: number;
  openAttemptId: string | null;
  passPercent: typeof LEVEL_SKIP_PASS_PERCENT;
  itemCount: number;
}

export interface LevelSkipItemDto {
  exerciseId: string;
  type: string;
  prompt: Record<string, unknown>;
}

export interface LevelSkipAttemptDto {
  id: string;
  status: 'OPEN' | 'FINALIZED';
  fromLevel: LevelRefDto;
  toLevel: LevelRefDto;
  items: LevelSkipItemDto[];
  responses: Record<string, unknown>;
  startedAt: string;
}

export interface LevelSkipResultDto {
  attemptId: string;
  scorePercent: number;
  passed: boolean;
  levelUp: LevelUpDto | null;
  xpAwarded: number;
  achievement: AchievementDto | null;
  perItem: Array<{ exerciseId: string; correct: boolean }>;
}

export class LevelSkipError extends Error {
  status: number;
  error: { code: string; message: string };
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.error = { code, message };
    this.name = 'LevelSkipError';
  }
}
