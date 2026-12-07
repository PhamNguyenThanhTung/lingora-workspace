import { getProductPrisma } from '../db/index.js';
import { isValidUuid, type ApiErrorEnvelope } from '../frameworks/index.ts';
import { getAssessmentVersion } from './assembly.ts';
import { isVersionAction, nextVersionStatus, type VersionAction } from './version-transitions.ts';
import { recordAdminAudit } from '../audit/record.ts';
import type { KnownAuditEventAction } from '../audit/types.ts';

const AUDIT_ACTION_BY_VERSION_ACTION: Record<VersionAction, KnownAuditEventAction> = {
  APPROVE: 'ASSESSMENT_VERSION_APPROVED',
  REQUEST_CHANGES: 'ASSESSMENT_VERSION_CHANGES_REQUESTED',
  PUBLISH: 'ASSESSMENT_VERSION_PUBLISHED',
  ARCHIVE: 'ASSESSMENT_VERSION_ARCHIVED',
  WITHDRAW: 'ASSESSMENT_VERSION_WITHDRAWN',
};

type Result = { status: number; data?: unknown; error?: ApiErrorEnvelope['error'] };

const fail = (status: number, code: string, message: string): Result => ({ status, error: { code, message } });

/**
 * Moves an AssessmentVersion through review/publish. PUBLISH deactivates (archives) the blueprint's
 * previously active version in the same transaction because only one version per blueprint may be active.
 */
export async function transitionAssessmentVersion(
  adminAccountId: string,
  versionId: string,
  rawBody: unknown,
  prismaClient?: any,
): Promise<Result> {
  if (!isValidUuid(versionId)) return fail(400, 'INVALID_ID', 'Mã định danh phiên bản đánh giá không đúng định dạng UUID.');
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  if (!isVersionAction(body.action)) return fail(400, 'VALIDATION_ERROR', 'action không hợp lệ.');
  const expected = body.expectedRowVersion;
  if (typeof expected !== 'string' || !/^[1-9]\d{0,18}$/.test(expected)) {
    return fail(400, 'VALIDATION_ERROR', 'expectedRowVersion phải là chuỗi số nguyên dương.');
  }
  const action = body.action;
  const id = versionId.toLowerCase();
  const adminId = adminAccountId.toLowerCase();
  const prisma = prismaClient || getProductPrisma();

  const account = await prisma.account.findUnique({ where: { id: adminId }, select: { role: true, status: true } });
  if (!account || account.role !== 'ADMIN') return fail(403, 'FORBIDDEN', 'Chỉ quản trị viên mới có quyền duyệt phiên bản đánh giá.');
  if (account.status !== 'ACTIVE') return fail(403, 'ACCOUNT_INACTIVE', 'Tài khoản quản trị viên đang chờ duyệt hoặc đã bị vô hiệu hóa.');

  const outcome = await prisma.$transaction(async (tx: any): Promise<Result | null> => {
    const rows = await tx.$queryRaw`
      SELECT id::text AS id, blueprint_id::text AS "blueprintId", status, row_version::text AS "rowVersion"
      FROM app.assessment_versions WHERE id = ${id}::uuid FOR UPDATE
    `;
    const version = rows[0];
    if (!version) return fail(404, 'VERSION_NOT_FOUND', 'Không tìm thấy phiên bản đánh giá yêu cầu.');
    if (version.rowVersion !== expected) {
      return fail(409, 'STALE_VERSION', 'Phiên bản đã bị thay đổi bởi tác vụ khác. Vui lòng tải lại.');
    }
    const next = nextVersionStatus(action, version.status);
    if (!next) return fail(409, 'INVALID_TRANSITION', `Không thể thực hiện ${action} khi phiên bản ở trạng thái ${version.status}.`);

    if (action === 'APPROVE') {
      await tx.$executeRaw`UPDATE app.assessment_versions SET status = ${next}, approved_by = ${adminId}::uuid, approved_at = now(), updated_at = now(), row_version = row_version + 1 WHERE id = ${id}::uuid`;
    } else if (action === 'PUBLISH') {
      await tx.$executeRaw`UPDATE app.assessment_versions SET status = 'ARCHIVED', is_active = false, ended_at = now(), updated_at = now(), row_version = row_version + 1 WHERE blueprint_id = ${version.blueprintId}::uuid AND is_active = true AND id <> ${id}::uuid`;
      await tx.$executeRaw`UPDATE app.assessment_versions SET status = ${next}, is_active = true, published_by = ${adminId}::uuid, published_at = now(), ended_at = NULL, updated_at = now(), row_version = row_version + 1 WHERE id = ${id}::uuid`;
    } else if (action === 'ARCHIVE') {
      await tx.$executeRaw`UPDATE app.assessment_versions SET status = ${next}, is_active = false, ended_at = now(), updated_at = now(), row_version = row_version + 1 WHERE id = ${id}::uuid`;
    } else {
      await tx.$executeRaw`UPDATE app.assessment_versions SET status = ${next}, ended_at = CASE WHEN ${action} = 'WITHDRAW' THEN now() ELSE ended_at END, updated_at = now(), row_version = row_version + 1 WHERE id = ${id}::uuid`;
    }
    await recordAdminAudit(tx, adminId, {
      action: AUDIT_ACTION_BY_VERSION_ACTION[action],
      targetType: 'ASSESSMENT_VERSION',
      targetId: id,
      safeContext: { blueprintId: version.blueprintId, fromStatus: version.status, toStatus: next },
    });
    return null;
  }).catch(() => fail(503, 'SERVICE_UNAVAILABLE', 'Cơ sở dữ liệu tạm thời không phản hồi. Vui lòng thử lại sau.'));

  if (outcome) return outcome;
  return getAssessmentVersion(adminAccountId, id, prisma);
}
