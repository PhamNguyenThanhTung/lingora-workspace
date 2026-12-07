import type { KnownAuditEventAction, KnownAuditEventTargetType } from './types.ts';

export interface AdminAuditEntry {
  action: KnownAuditEventAction;
  targetType: KnownAuditEventTargetType;
  targetId: string;
  targetVersionId?: string | null;
  /** Small, non-sensitive identifiers (codes, parent ids) so a deleted target stays recognisable. */
  safeContext?: Record<string, string | number | null>;
}

/**
 * Appends a SUCCESS audit event for an ADMIN account action. Call it inside the same
 * transaction as the mutation so the event exists if and only if the change committed.
 */
export async function recordAdminAudit(tx: any, adminAccountId: string, entry: AdminAuditEntry): Promise<void> {
  await tx.auditEvent.create({
    data: {
      actorKind: 'ACCOUNT',
      actorId: adminAccountId.toLowerCase(),
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId.toLowerCase(),
      targetVersionId: entry.targetVersionId ? entry.targetVersionId.toLowerCase() : null,
      outcome: 'SUCCESS',
      ...(entry.safeContext ? { safeContext: entry.safeContext } : {}),
    },
  });
}
