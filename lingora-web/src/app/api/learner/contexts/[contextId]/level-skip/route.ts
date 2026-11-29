import { handleLevelSkipRoute } from '../../../../../../server/level-skip/http.ts';
import { getEligibility, startAttempt } from '../../../../../../server/level-skip/service.ts';

export const dynamic = 'force-dynamic';
type Params = { params: Promise<{ contextId: string }> };

export async function GET(request: Request, { params }: Params) {
  const { contextId } = await params;
  return handleLevelSkipRoute(request, { mutating: false }, async ({ userId }) => ({ status: 200, data: await getEligibility(userId, contextId) }));
}

export async function POST(request: Request, { params }: Params) {
  const { contextId } = await params;
  return handleLevelSkipRoute(request, { mutating: true, json: true }, async ({ userId }) => {
    const { attempt, created } = await startAttempt(userId, contextId);
    return { status: created ? 201 : 200, data: attempt };
  });
}
