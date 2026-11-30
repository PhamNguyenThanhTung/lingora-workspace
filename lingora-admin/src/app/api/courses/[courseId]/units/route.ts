import {
  authenticateStaff,
  rejectUnsafeMutation,
  invalidIdResponse,
  readJsonBody,
  serviceResponse,
} from '../../../../../server/auth/route-guard.ts';
import {
  isValidUuid,
  listUnits,
  createUnit,
} from '../../../../../server/units/index.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {

  const { courseId } = await params;
  if (!isValidUuid(courseId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await listUnits(courseId), guard.headers);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {

  const rejected = rejectUnsafeMutation(request, { json: true });
  if (rejected) return rejected;

  const { courseId } = await params;
  if (!isValidUuid(courseId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  const parsed = await readJsonBody(request, guard.headers);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  return serviceResponse(await createUnit(courseId, body), guard.headers, 201);
}
