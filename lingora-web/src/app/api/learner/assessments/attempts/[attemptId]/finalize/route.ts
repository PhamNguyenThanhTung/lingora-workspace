import { handleLevelSkipRoute } from '../../../../../../../server/level-skip/http.ts';
import { finalizeAssessmentAttempt } from '../../../../../../../server/assessment/service.ts';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  return handleLevelSkipRoute(request, { mutating: true, json: true }, async ({ userId, body }) => ({
    status: 200,
    data: await finalizeAssessmentAttempt(userId, attemptId, body),
  }));
}
