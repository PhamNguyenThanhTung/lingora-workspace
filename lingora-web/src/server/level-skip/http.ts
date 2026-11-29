import 'server-only';
import { cookies } from 'next/headers.js';
import { buildAuthResponseHeaders, validateSameOrigin, verifyLearnerIdentity } from '../auth/index.ts';
import { LevelSkipError } from './dto.ts';
import { AssessmentError } from '../assessment/dto.ts';

const baseHeaders = { 'Cache-Control': 'no-store, private' };

function errorResponse(status: number, code: string, message: string, headers: HeadersInit = baseHeaders) {
  return Response.json({ error: { code, message } }, { status, headers });
}

/**
 * Shared shell of the level-skip routes: same-origin + JSON content-type for writes, learner identity,
 * JSON body parsing, and mapping of LevelSkipError to the standard `{ error: { code, message } }` payload.
 */
export async function handleLevelSkipRoute(
  request: Request,
  options: { mutating: boolean; json?: boolean },
  run: (ctx: { userId: string; body: unknown }) => Promise<{ status: number; data: unknown }>
): Promise<Response> {
  if (options.mutating && !validateSameOrigin(request)) {
    return errorResponse(403, 'FORBIDDEN_ORIGIN', 'Yêu cầu bị từ chối do không cùng nguồn gốc.');
  }
  if (options.json && !(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) {
    return errorResponse(415, 'UNSUPPORTED_MEDIA_TYPE', 'Yêu cầu yêu cầu Content-Type application/json.');
  }
  const refreshed = new Headers();
  const verified = await verifyLearnerIdentity({ cookieStore: await cookies(), responseHeaders: refreshed });
  const headers = buildAuthResponseHeaders(baseHeaders);
  refreshed.forEach((value, key) => headers.set(key, value));
  if (!verified.ok) return Response.json({ error: verified.error }, { status: verified.status, headers });

  let body: unknown = {};
  if (options.json) {
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, 'VALIDATION_ERROR', 'Dữ liệu JSON không hợp lệ.', headers);
    }
  }
  try {
    const { status, data } = await run({ userId: verified.user.id, body });
    return Response.json({ data }, { status, headers });
  } catch (err: any) {
    if (err instanceof LevelSkipError || err instanceof AssessmentError) return errorResponse(err.status, err.error.code, err.message, headers);
    console.error('[level-skip] unexpected error', err);
    return errorResponse(503, 'SERVICE_UNAVAILABLE', 'Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.', headers);
  }
}
