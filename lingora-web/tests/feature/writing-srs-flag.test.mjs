import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isWritingSrsEnabled } from '../../src/server/srs/session-service.ts';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

function withEnv(enabled, ids, fn) {
  const prior = [process.env.WRITING_SRS_ENABLED, process.env.WRITING_SRS_LEARNER_IDS];
  if (enabled === undefined) delete process.env.WRITING_SRS_ENABLED; else process.env.WRITING_SRS_ENABLED = enabled;
  if (ids === undefined) delete process.env.WRITING_SRS_LEARNER_IDS; else process.env.WRITING_SRS_LEARNER_IDS = ids;
  try { fn(); } finally {
    if (prior[0] === undefined) delete process.env.WRITING_SRS_ENABLED; else process.env.WRITING_SRS_ENABLED = prior[0];
    if (prior[1] === undefined) delete process.env.WRITING_SRS_LEARNER_IDS; else process.env.WRITING_SRS_LEARNER_IDS = prior[1];
  }
}

test('writing SRS flag: off unless ENABLED=true', () => {
  withEnv(undefined, A, () => assert.equal(isWritingSrsEnabled(A), false));
  withEnv('false', '*', () => assert.equal(isWritingSrsEnabled(A), false));
});

test('writing SRS flag: allow-list is case-insensitive and trims', () => {
  withEnv('true', ` ${B} , ${A.toUpperCase()} `, () => {
    assert.equal(isWritingSrsEnabled(A), true);
    assert.equal(isWritingSrsEnabled(B), true);
    assert.equal(isWritingSrsEnabled('33333333-3333-4333-8333-333333333333'), false);
  });
  withEnv('true', '', () => assert.equal(isWritingSrsEnabled(A), false));
});

test('writing SRS flag: "*" enables every learner', () => {
  withEnv('true', ' * ', () => {
    assert.equal(isWritingSrsEnabled(A), true);
    assert.equal(isWritingSrsEnabled(B), true);
  });
});
