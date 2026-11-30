import { cookies } from 'next/headers.js';
import { verifyStaffIdentity, validateSameOrigin, buildAuthResponseHeaders } from './index.ts';

type StaffRole = Parameters<typeof verifyStaffIdentity>[0]['requiredRole'];

/** Headers used for responses produced before authentication has run. */
export const DEFAULT_ROUTE_HEADERS = { 'Cache-Control': 'no-store, private' } as const;

function errorResponse(
  status: number,
  code: string,
  message: string,
  headers: HeadersInit
): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

/**
 * Pre-auth guard for mutating routes: rejects a cross-origin request (403) and,
 * when `json` is set, a non-JSON content type (415). Returns null when the request may proceed.
 */
export function rejectUnsafeMutation(
  request: Request,
  { json = false }: { json?: boolean } = {}
): Response | null {
  if (!validateSameOrigin(request)) {
    return errorResponse(
      403,
      'FORBIDDEN_ORIGIN',
      'Yêu cầu bị từ chối do nguồn gốc (Origin) không hợp lệ.',
      DEFAULT_ROUTE_HEADERS
    );
  }
  if (json && !(request.headers.get('content-type') || '').includes('application/json')) {
    return errorResponse(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Định dạng yêu cầu phải là application/json.',
      DEFAULT_ROUTE_HEADERS
    );
  }
  return null;
}

/** 400 INVALID_ID response for a malformed UUID path parameter. */
export function invalidIdResponse(): Response {
  return errorResponse(
    400,
    'INVALID_ID',
    'Mã định danh UUID không đúng định dạng.',
    DEFAULT_ROUTE_HEADERS
  );
}

export type StaffAuthGuard =
  | { ok: true; headers: Headers; auth: Extract<Awaited<ReturnType<typeof verifyStaffIdentity>>, { ok: true }> }
  | { ok: false; response: Response };

/**
 * Verifies the staff identity from the request cookies and builds the response headers
 * (default no-store plus any refreshed-session headers).
 */
export async function authenticateStaff(requiredRole: StaffRole): Promise<StaffAuthGuard> {
  const refreshedHeaders = new Headers();
  const cookieStore = await cookies();
  const authResult = await verifyStaffIdentity({
    cookieStore,
    requiredRole,
    responseHeaders: refreshedHeaders,
  });

  const headers = buildAuthResponseHeaders({ ...DEFAULT_ROUTE_HEADERS });
  refreshedHeaders.forEach((val, key) => {
    headers.set(key, val);
  });

  if (!authResult.ok) {
    return {
      ok: false,
      response: Response.json({ error: authResult.error }, { status: authResult.status, headers }),
    };
  }
  return { ok: true, headers, auth: authResult };
}

/** Parses the JSON body, returning a 400 MALFORMED_JSON response on failure. */
export async function readJsonBody(
  request: Request,
  headers: Headers
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'MALFORMED_JSON', 'Dữ liệu JSON không hợp lệ.', headers),
    };
  }
}

/** Maps a service `{ data } | { error, status }` result to a Response. */
export function serviceResponse(
  result: { error?: unknown; status?: number; data?: unknown },
  headers: Headers,
  successStatus = 200
): Response {
  if (result.error) {
    return Response.json({ error: result.error }, { status: result.status, headers });
  }
  if (successStatus === 204) {
    return new Response(null, { status: 204, headers });
  }
  return Response.json(result.data, { status: successStatus, headers });
}
