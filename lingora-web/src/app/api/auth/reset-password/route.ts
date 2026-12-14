import { cookies } from 'next/headers.js';
import { z } from 'zod';
import {
  createSupabaseServerClient,
  validateSameOrigin,
  buildAuthResponseHeaders,
  isProviderAvailabilityError,
  verifyLearnerIdentity,
} from '../../../../server/auth/index.ts';

export const dynamic = 'force-dynamic';

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
      .max(72, 'Mật khẩu quá dài. Vui lòng rút ngắn mật khẩu.'),
    tokenHash: z.string().regex(/^[A-Za-z0-9_-]{1,512}$/, 'Liên kết không hợp lệ.').optional(),
  })
  .strict();

const LINK_INVALID = {
  code: 'RESET_LINK_INVALID',
  message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.',
} as const;
const UNAVAILABLE = {
  code: 'SERVICE_UNAVAILABLE',
  message: 'Dịch vụ xác thực tạm thời không phản hồi. Vui lòng thử lại sau.',
} as const;

function safeCode(err: unknown): string {
  const raw = err && typeof err === 'object' ? (err as { code?: unknown }).code : undefined;
  return typeof raw === 'string' && /^[a-z0-9_]{1,64}$/.test(raw) ? raw : 'unknown';
}

export async function POST(request: Request) {
  const defaultHeaders = { 'Cache-Control': 'no-store, private' };
  const fail = (status: number, error: { code: string; message: string }, headers: HeadersInit = defaultHeaders) =>
    Response.json({ error }, { status, headers });

  if (!validateSameOrigin(request)) {
    return fail(403, { code: 'FORBIDDEN_ORIGIN', message: 'Yêu cầu bị từ chối do nguồn gốc (Origin) không hợp lệ.' });
  }
  if (!(request.headers.get('content-type') || '').includes('application/json')) {
    return fail(415, { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Định dạng yêu cầu phải là application/json.' });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, { code: 'MALFORMED_JSON', message: 'Dữ liệu JSON trong yêu cầu không hợp lệ.' });
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, { code: 'VALIDATION_ERROR', message: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ.' });
  }
  const { password, tokenHash } = parsed.data;

  const cookieStore = await cookies();
  const refreshedHeaders = new Headers();
  const responseHeaders = () => {
    const headers = buildAuthResponseHeaders(defaultHeaders);
    refreshedHeaders.forEach((val, key) => headers.set(key, val));
    return headers;
  };

  let supabase;
  try {
    supabase = createSupabaseServerClient(cookieStore, refreshedHeaders);
  } catch {
    return fail(503, { code: 'SERVICE_UNAVAILABLE', message: 'Cấu hình hệ thống xác thực chưa khả dụng.' });
  }

  try {
    // Custom-template links carry a token_hash: consume it here (POST only), which
    // establishes the recovery session. PKCE links already did so in /auth/reset.
    if (tokenHash) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
      if (error) {
        if (isProviderAvailabilityError(error)) return fail(503, UNAVAILABLE, responseHeaders());
        console.warn('learner_password_reset_failed', { phase: 'otp_verify', code: safeCode(error) });
        return fail(400, LINK_INVALID, responseHeaders());
      }
    }

    // Only an active, confirmed learner account may change its password here.
    const identity = await verifyLearnerIdentity({ authClient: supabase, responseHeaders: refreshedHeaders });
    if (!identity.ok) {
      if (identity.status === 503) return fail(503, identity.error, responseHeaders());
      if (identity.status !== 401) await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      return fail(
        identity.status === 401 ? 400 : identity.status,
        identity.status === 401 ? LINK_INVALID : identity.error,
        responseHeaders()
      );
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      if (isProviderAvailabilityError(updateError)) return fail(503, UNAVAILABLE, responseHeaders());
      const code = safeCode(updateError);
      if (code === 'same_password') {
        return fail(400, { code: 'SAME_PASSWORD', message: 'Mật khẩu mới phải khác mật khẩu cũ.' }, responseHeaders());
      }
      if (code === 'weak_password') {
        return fail(400, { code: 'WEAK_PASSWORD', message: 'Mật khẩu quá yếu. Vui lòng chọn mật khẩu khác.' }, responseHeaders());
      }
      if (code === 'over_request_rate_limit' || (updateError as { status?: number }).status === 429) {
        return fail(429, { code: 'RATE_LIMITED', message: 'Yêu cầu gửi quá nhanh. Vui lòng thử lại sau giây lát.' }, responseHeaders());
      }
      console.warn('learner_password_reset_failed', { phase: 'update_user', code });
      return fail(400, LINK_INVALID, responseHeaders());
    }

    // Revoke every session (including any an attacker may hold) and require a fresh login.
    await supabase.auth.signOut({ scope: 'global' }).catch(() => undefined);
  } catch (err) {
    if (isProviderAvailabilityError(err)) return fail(503, UNAVAILABLE, responseHeaders());
    console.warn('learner_password_reset_failed', { phase: 'unexpected', code: safeCode(err) });
    return fail(400, LINK_INVALID, responseHeaders());
  }

  return Response.json(
    { ok: true, message: 'Đổi mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.' },
    { status: 200, headers: responseHeaders() }
  );
}
