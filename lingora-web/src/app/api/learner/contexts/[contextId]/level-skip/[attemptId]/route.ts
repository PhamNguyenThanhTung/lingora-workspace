import { handleLevelSkipRoute } from '../../../../../../../server/level-skip/http.ts';
import { getAttempt } from '../../../../../../../server/level-skip/service.ts';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ contextId: string; attemptId: string }> }) {
  const { contextId, attemptId } = await params;
  return handleLevelSkipRoute(request, { mutating: false }, async ({ userId }) => ({ status: 200, data: await getAttempt(userId, contextId, attemptId) }));
}
