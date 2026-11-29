import { handleLevelSkipRoute } from '../../../../../../../../server/level-skip/http.ts';
import { finalizeAttempt } from '../../../../../../../../server/level-skip/service.ts';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ contextId: string; attemptId: string }> }) {
  const { contextId, attemptId } = await params;
  return handleLevelSkipRoute(request, { mutating: true, json: true }, async ({ userId, body }) => ({
    status: 200,
    data: await finalizeAttempt(userId, contextId, attemptId, body),
  }));
}
