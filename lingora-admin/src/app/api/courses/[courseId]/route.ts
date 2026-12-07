import {
  authenticateStaff,
  rejectUnsafeMutation,
  invalidIdResponse,
  readJsonBody,
  serviceResponse,
} from '../../../../server/auth/route-guard.ts';
import {
  isValidUuid,
  getCourse,
  updateCourse,
  deleteCourse,
} from '../../../../server/courses/index.ts';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  const { courseId } = await params;
  if (!isValidUuid(courseId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await getCourse(courseId), guard.headers);
}

export async function PATCH(request: Request, { params }: Ctx) {
  const rejected = rejectUnsafeMutation(request, { json: true });
  if (rejected) return rejected;

  const { courseId } = await params;
  if (!isValidUuid(courseId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  const parsed = await readJsonBody(request, guard.headers);
  if (!parsed.ok) return parsed.response;

  return serviceResponse(await updateCourse(courseId, parsed.body), guard.headers);
}

export async function DELETE(request: Request, { params }: Ctx) {
  const rejected = rejectUnsafeMutation(request);
  if (rejected) return rejected;

  const { courseId } = await params;
  if (!isValidUuid(courseId)) return invalidIdResponse();

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await deleteCourse(courseId, undefined, guard.auth.account.id), guard.headers, 204);
}
