import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  createReviewSession,
  revealSessionCurrentItem,
  submitSessionReview,
} from '../../../src/server/srs/session-service.ts';

// Exercise the real v2 service against the fixture DB, including memory state and gamification.
export async function reviewSrsCardForTest(db, learnerId, cardId, rating = 'REMEMBERED') {
  const session = await createReviewSession(learnerId, { limit: 1, skills: ['MEANING'] }, db);
  assert.equal(session.currentItem?.cardId, cardId, 'The fixture card must be the next due card');
  await revealSessionCurrentItem(learnerId, session.sessionId, { cardId }, db);
  const operationKey = randomUUID();
  await submitSessionReview(learnerId, session.sessionId, { cardId, operationKey, rating }, db);
  return db.srsReviewOperation.findUnique({ where: { learnerId_operationKey: { learnerId, operationKey } } });
}
