import {
  authenticateStaff,
  rejectUnsafeMutation,
  invalidIdResponse,
  readJsonBody,
  serviceResponse,
} from '../../../../../server/auth/route-guard.ts';
import {
  isValidUuid,
  listLevels,
  createLevel,
} from '../../../../../server/levels/index.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ frameworkId: string }> }
) {

  const { frameworkId } = await params;
  if (!isValidUuid(frameworkId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await listLevels(frameworkId), guard.headers);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ frameworkId: string }> }
) {

  const rejected = rejectUnsafeMutation(request, { json: true });
  if (rejected) return rejected;

  const { frameworkId } = await params;
  if (!isValidUuid(frameworkId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  const parsed = await readJsonBody(request, guard.headers);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  return serviceResponse(await createLevel(frameworkId, body), guard.headers, 201);
}
