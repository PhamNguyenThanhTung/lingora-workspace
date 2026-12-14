import { cookies } from 'next/headers.js';
import { NextResponse } from 'next/server.js';
import {
  createSupabaseServerClient,
  buildAuthResponseHeaders,
} from '../../../server/auth/index.ts';

export const dynamic = 'force-dynamic';

const TOKEN_HASH_REGEX = /^[A-Za-z0-9_-]{1,512}$/;

/**
 * Landing route for the password-recovery email. Destinations are fixed
 * (/reset-password or /forgot-password); no caller-supplied redirect is honoured.
 * - `?code` (PKCE, default template): exchange for a recovery session, then show the form.
 * - `?token_hash&type=recovery` (custom template): pass the hash on without consuming it,
 *   so email link scanners cannot burn the token; the form's POST verifies it.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const invalidUrl = new URL('/forgot-password', requestUrl.origin);
  invalidUrl.searchParams.set('error', 'reset_link_invalid');
  const invalid = () =>
    NextResponse.redirect(invalidUrl.toString(), { status: 303, headers: buildAuthResponseHeaders() });

  if (requestUrl.searchParams.has('error') || requestUrl.searchParams.has('error_code')) {
    return invalid();
  }

  const code = requestUrl.searchParams.get('code');
  if (code) {
    const cookieStore = await cookies();
    const refreshedHeaders = new Headers();
    let failed = false;
    try {
      const supabase = createSupabaseServerClient(cookieStore, refreshedHeaders);
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      failed = Boolean(error);
    } catch {
      failed = true;
    }

    if (failed) {
      console.warn('learner_password_reset_link_failed', { phase: 'pkce_exchange' });
    }
    const headers = buildAuthResponseHeaders({ 'Referrer-Policy': 'no-referrer' });
    refreshedHeaders.forEach((val, key) => headers.set(key, val));
    const target = failed ? invalidUrl : new URL('/reset-password', requestUrl.origin);
    return NextResponse.redirect(target.toString(), { status: 303, headers });
  }

  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type');
  if (tokenHash !== null && type === 'recovery' && TOKEN_HASH_REGEX.test(tokenHash)) {
    const resetUrl = new URL('/reset-password', requestUrl.origin);
    resetUrl.searchParams.set('token_hash', tokenHash);
    return NextResponse.redirect(resetUrl.toString(), {
      status: 303,
      headers: buildAuthResponseHeaders({ 'Referrer-Policy': 'no-referrer' }),
    });
  }

  return invalid();
}
