import {
  authenticateStaff,
  rejectUnsafeMutation,
  invalidIdResponse,
  readJsonBody,
  serviceResponse,
} from '../../../../server/auth/route-guard.ts';
import {
  isValidUuid,
  getFramework,
  updateFramework,
  deleteFramework,
} from '../../../../server/frameworks/index.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ frameworkId: string }> }
) {

  const { frameworkId } = await params;
  if (!isValidUuid(frameworkId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await getFramework(frameworkId), guard.headers);
}

export async function PATCH(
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

  return serviceResponse(await updateFramework(frameworkId, body), guard.headers);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ frameworkId: string }> }
) {

  const rejected = rejectUnsafeMutation(request);
  if (rejected) return rejected;

  const { frameworkId } = await params;
  if (!isValidUuid(frameworkId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await deleteFramework(frameworkId, undefined, guard.auth.account.id), guard.headers, 204);
}
