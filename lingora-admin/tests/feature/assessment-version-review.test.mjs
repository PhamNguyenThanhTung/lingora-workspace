import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

mock.module('server-only', { exports: {} });
const { nextVersionStatus, availableVersionActions } = await import('../../src/server/assessments/version-transitions.ts');
const { transitionAssessmentVersion } = await import('../../src/server/assessments/version-review.ts');

const adminId = '5650336e-550c-413d-b2a8-4afa2e4d9160';
const versionId = 'b27e83b9-0945-461b-90c1-43de495a79c3';

test('lifecycle table allows only the intended moves', () => {
  assert.equal(nextVersionStatus('APPROVE', 'IN_REVIEW'), 'APPROVED');
  assert.equal(nextVersionStatus('PUBLISH', 'IN_REVIEW'), null);
  assert.equal(nextVersionStatus('PUBLISH', 'APPROVED'), 'PUBLISHED');
  assert.equal(nextVersionStatus('ARCHIVE', 'APPROVED'), null);
  assert.equal(nextVersionStatus('WITHDRAW', 'PUBLISHED'), null);
  assert.deepEqual(availableVersionActions('IN_REVIEW'), ['APPROVE', 'REQUEST_CHANGES', 'WITHDRAW']);
  assert.deepEqual(availableVersionActions('PUBLISHED'), ['ARCHIVE']);
  assert.deepEqual(availableVersionActions('ARCHIVED'), []);
});

function fakePrisma(version) {
  const writes = [];
  const audits = [];
  const tx = {
    $queryRaw: async () => (version ? [version] : []),
    $executeRaw: async (strings) => { writes.push(strings.join('?')); return 1; },
    auditEvent: { create: async ({ data }) => { audits.push(data); return data; } },
  };
  return {
    writes,
    audits,
    account: { findUnique: async () => ({ role: 'ADMIN', status: 'ACTIVE' }) },
    $transaction: async (fn) => fn(tx),
    assessmentVersion: {
      findUnique: async () => ({ id: versionId, blueprintId: 'bp', versionNo: 1, blueprintGeneration: 1n, blueprintSnapshot: {}, assembledAt: new Date(), assemblyInputHash: 'h', status: 'APPROVED', isActive: false, createdAt: new Date(), updatedAt: new Date(), rowVersion: 2n, items: [] }),
    },
    $queryRaw: async () => [{ id: versionId, blueprintGeneration: '1', coverageCatalogGeneration: '1' }],
  };
}

test('rejects bad input, missing version, stale row version and illegal transitions', async () => {
  assert.equal((await transitionAssessmentVersion(adminId, 'nope', {}, fakePrisma(null))).status, 400);
  assert.equal((await transitionAssessmentVersion(adminId, versionId, { action: 'X', expectedRowVersion: '1' }, fakePrisma(null))).status, 400);
  assert.equal((await transitionAssessmentVersion(adminId, versionId, { action: 'APPROVE', expectedRowVersion: '1' }, fakePrisma(null))).status, 404);
  const base = { id: versionId, blueprintId: 'bp', status: 'IN_REVIEW', rowVersion: '1' };
  assert.equal((await transitionAssessmentVersion(adminId, versionId, { action: 'APPROVE', expectedRowVersion: '9' }, fakePrisma(base))).error.code, 'STALE_VERSION');
  assert.equal((await transitionAssessmentVersion(adminId, versionId, { action: 'PUBLISH', expectedRowVersion: '1' }, fakePrisma(base))).error.code, 'INVALID_TRANSITION');
});

test('PUBLISH archives the previously active version before activating', async () => {
  const prisma = fakePrisma({ id: versionId, blueprintId: 'bp', status: 'APPROVED', rowVersion: '2' });
  const result = await transitionAssessmentVersion(adminId, versionId, { action: 'PUBLISH', expectedRowVersion: '2' }, prisma);
  assert.equal(result.status, 200);
  assert.equal(prisma.writes.length, 2);
  assert.match(prisma.writes[0], /ARCHIVED/);
  assert.match(prisma.writes[1], /is_active = true/);
  assert.equal(prisma.audits.length, 1);
  assert.equal(prisma.audits[0].action, 'ASSESSMENT_VERSION_PUBLISHED');
  assert.equal(prisma.audits[0].targetType, 'ASSESSMENT_VERSION');
  assert.deepEqual(prisma.audits[0].safeContext, { blueprintId: 'bp', fromStatus: 'APPROVED', toStatus: 'PUBLISHED' });
});
