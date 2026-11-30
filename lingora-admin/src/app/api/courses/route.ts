import {
  authenticateStaff,
  rejectUnsafeMutation,
  readJsonBody,
  serviceResponse,
} from '../../../server/auth/route-guard.ts';
import { listCourses, createCourse } from '../../../server/courses/index.ts';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  return serviceResponse(await listCourses(), guard.headers);
}

export async function POST(request: Request) {
  const rejected = rejectUnsafeMutation(request, { json: true });
  if (rejected) return rejected;

  const guard = await authenticateStaff('ADMIN');
  if (!guard.ok) return guard.response;

  const parsed = await readJsonBody(request, guard.headers);
  if (!parsed.ok) return parsed.response;

  return serviceResponse(await createCourse(parsed.body), guard.headers, 201);
}
