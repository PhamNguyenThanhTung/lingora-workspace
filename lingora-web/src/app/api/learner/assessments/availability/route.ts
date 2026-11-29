import { handleLevelSkipRoute } from '../../../../../server/level-skip/http.ts';
import { getAssessmentAvailability } from '../../../../../server/assessment/service.ts';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const purpose = url.searchParams.get('purpose') === 'LEVEL_UP' ? 'LEVEL_UP' : 'PLACEMENT';
  return handleLevelSkipRoute(request, { mutating: false }, async ({ userId }) => ({
    status: 200,
    data: await getAssessmentAvailability(userId, url.searchParams.get('contextId') ?? '', purpose),
  }));
}
