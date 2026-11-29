import type { LevelUpDto } from '../context/level-progression.ts';
import type { AchievementDto } from '../gamification/dto.ts';

export const ASSESSMENT_MASTERY_PERCENT = 80;
export const ASSESSMENT_XP = 20;
export type AssessmentPurpose = 'PLACEMENT' | 'LEVEL_UP';

export interface AssessmentItemDto {
  itemId: string;
  position: number;
  type: string;
  prompt: Record<string, unknown>;
}

export interface AssessmentAttemptDto {
  id: string;
  purpose: AssessmentPurpose;
  status: 'OPEN' | 'FINALIZED';
  items: AssessmentItemDto[];
  startedAt: string;
}

export interface AssessmentResultDto {
  attemptId: string;
  purpose: AssessmentPurpose;
  scorePercent: number;
  passed: boolean | null;
  recommendedLevel: { id: string; code: string } | null;
  levelUp: LevelUpDto | null;
  xpAwarded: number;
  achievement: AchievementDto | null;
  perItem: Array<{ itemId: string; correct: boolean }>;
}

export class AssessmentError extends Error {
  status: number;
  error: { code: string; message: string };
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.error = { code, message };
    this.name = 'AssessmentError';
  }
}
