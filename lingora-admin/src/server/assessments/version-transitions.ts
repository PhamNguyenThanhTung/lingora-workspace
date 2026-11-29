export type VersionAction = 'APPROVE' | 'REQUEST_CHANGES' | 'PUBLISH' | 'ARCHIVE' | 'WITHDRAW';

export const VERSION_ACTIONS: readonly VersionAction[] = ['APPROVE', 'REQUEST_CHANGES', 'PUBLISH', 'ARCHIVE', 'WITHDRAW'];

interface Transition {
  from: readonly string[];
  to: string;
}

/** Pure lifecycle table for AssessmentVersion; the DB CHECK allows these statuses but enforces no ordering. */
export const VERSION_TRANSITIONS: Record<VersionAction, Transition> = {
  APPROVE: { from: ['IN_REVIEW'], to: 'APPROVED' },
  REQUEST_CHANGES: { from: ['IN_REVIEW'], to: 'CHANGES_REQUESTED' },
  PUBLISH: { from: ['APPROVED'], to: 'PUBLISHED' },
  ARCHIVE: { from: ['PUBLISHED'], to: 'ARCHIVED' },
  WITHDRAW: { from: ['IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED'], to: 'WITHDRAWN' },
};

export function isVersionAction(value: unknown): value is VersionAction {
  return typeof value === 'string' && (VERSION_ACTIONS as readonly string[]).includes(value);
}

export function nextVersionStatus(action: VersionAction, current: string): string | null {
  const transition = VERSION_TRANSITIONS[action];
  return transition.from.includes(current) ? transition.to : null;
}

/** Actions an Admin may take from a status (drives the UI buttons). */
export function availableVersionActions(current: string): VersionAction[] {
  return VERSION_ACTIONS.filter((action) => nextVersionStatus(action, current) !== null);
}
