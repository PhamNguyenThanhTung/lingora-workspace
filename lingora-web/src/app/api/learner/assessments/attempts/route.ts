import { handleLevelSkipRoute } from '../../../../../server/level-skip/http.ts';
import { startAssessmentAttempt } from '../../../../../server/assessment/service.ts';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return handleLevelSkipRoute(request, { mutating: true, json: true }, async ({ userId, body }) => {
    const { attempt, created } = await startAssessmentAttempt(userId, body);
    return { status: created ? 201 : 200, data: attempt };
  });
}
