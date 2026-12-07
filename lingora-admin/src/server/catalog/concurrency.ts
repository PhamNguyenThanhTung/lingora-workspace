import { z } from 'zod';

/**
 * Optimistic concurrency for catalogue edits. The edit token is updated_at (ISO, millisecond precision):
 * languages, frameworks and levels have no row_version, and a course's row_version also moves on unit edits.
 */
export const STALE_EDIT_ERROR = {
  code: 'STALE_VERSION',
  message: 'Dữ liệu đã được người khác thay đổi sau khi bạn mở biểu mẫu. Hãy tải lại trang rồi sửa lại.',
} as const;

export const expectedUpdatedAtSchema = z
  .string({ message: 'expectedUpdatedAt phải là chuỗi thời gian ISO.' })
  .datetime({ offset: true, message: 'expectedUpdatedAt phải là chuỗi thời gian ISO.' })
  .optional();

/** True when the stored updated_at (DB keeps microseconds) falls in the millisecond the client saw. */
export function matchesUpdatedAt(stored: Date | string | null | undefined, expected: string): boolean {
  if (!stored) return false;
  return Math.floor(new Date(stored).getTime()) === new Date(expected).getTime();
}

/** Prisma filter matching the same millisecond, so the UPDATE itself re-checks the token atomically. */
export function updatedAtWindow(expected: string): { gte: Date; lt: Date } {
  const t = new Date(expected).getTime();
  return { gte: new Date(t), lt: new Date(t + 1) };
}

export function isPrismaNotFound(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 'P2025';
}
