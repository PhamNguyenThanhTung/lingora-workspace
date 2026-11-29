import { handleLevelSkipRoute } from '../../../../../../server/level-skip/http.ts';
import { getAssessmentAttempt } from '../../../../../../server/assessment/service.ts';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  return handleLevelSkipRoute(request, { mutating: false }, async ({ userId }) => ({ status: 200, data: await getAssessmentAttempt(userId, attemptId) }));
}
