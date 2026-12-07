import {
  authenticateStaff,
  rejectUnsafeMutation,
  invalidIdResponse,
  readJsonBody,
  serviceResponse,
} from '../../../../server/auth/route-guard.ts';
import {
  isValidUuid,
  updateLanguage,
  deleteLanguage,
} from '../../../../server/languages/index.ts';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {

  const rejected = rejectUnsafeMutation(request, { json: true });
  if (rejected) return rejected;

  const { id } = await params;
  if (!isValidUuid(id)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  const parsed = await readJsonBody(request, guard.headers);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  return serviceResponse(await updateLanguage(id, body), guard.headers);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {

  const rejected = rejectUnsafeMutation(request);
  if (rejected) return rejected;

  const { id } = await params;
  if (!isValidUuid(id)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await deleteLanguage(id, undefined, guard.auth.account.id), guard.headers, 204);
}
