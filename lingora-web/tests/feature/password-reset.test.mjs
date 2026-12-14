import {test, beforeEach, afterEach, mock} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {getLearnerCookieName} from '../../src/server/auth/env.ts';

let jar;
const store = {
  getAll: () => [...jar].map(([name,value]) => ({name,value})),
  set: (name,value,options) => options?.maxAge === 0 ? jar.delete(name) : jar.set(name,value),
};
mock.module('next/headers.js', {exports:{cookies:async()=>store}});
const auth = await import('../../src/server/auth/index.ts');
let identity;
mock.module('../../src/server/auth/index.ts', {exports:{...auth,
  // Real SDK getUser (so the recovery session must exist), synthetic account-status decision.
  verifyLearnerIdentity: async ({authClient}) => {
    const {data,error} = await authClient.auth.getUser();
    if (error || !data?.user) return {ok:false,status:401,error:{code:'UNAUTHENTICATED',message:'Login required'}};
    return identity;
  },
}});
const {POST:forgot} = await import('../../src/app/api/auth/forgot-password/route.ts');
const {GET:landing} = await import('../../src/app/auth/reset/route.ts');
const {POST:reset} = await import('../../src/app/api/auth/reset-password/route.ts');

const originalFetch = globalThis.fetch;
const originalEnv = {...process.env};
const originalWarn = console.warn;
const origin = 'https://learner.test';
const user = {id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',email:'synthetic@example.test',email_confirmed_at:'2026-01-01T00:00:00Z'};
const session = {access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user};
let calls, challenge, recoverResult, updateResult, warnings;

beforeEach(() => {
  jar = new Map(); calls = []; warnings = []; challenge = null;
  recoverResult = null; updateResult = null;
  identity = {ok:true,user:{id:user.id}};
  console.warn = (...args) => warnings.push(args);
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://synthetic.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'synthetic-publishable-key';
  process.env.NODE_ENV = 'production';
  globalThis.fetch = async (url, options = {}) => {
    const u = new URL(String(url));
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({path:u.pathname, method:options.method ?? 'GET', query:u.search, body});
    if (u.pathname === '/auth/v1/recover') {
      challenge = body.code_challenge;
      if (recoverResult) return Response.json(recoverResult.body,{status:recoverResult.status,headers:{'x-supabase-api-version':'2024-01-01'}});
      return Response.json({});
    }
    if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'pkce') {
      assert.equal(createHash('sha256').update(body.code_verifier).digest('base64url'), challenge);
      return Response.json(session);
    }
    if (u.pathname === '/auth/v1/verify') return Response.json(session);
    if (u.pathname === '/auth/v1/user' && (options.method ?? 'GET') === 'GET') return Response.json(user);
    if (u.pathname === '/auth/v1/user' && options.method === 'PUT') {
      if (updateResult) return Response.json(updateResult.body,{status:updateResult.status,headers:{'x-supabase-api-version':'2024-01-01'}});
      return Response.json(user);
    }
    if (u.pathname === '/auth/v1/logout') return new Response(null,{status:204});
    throw new Error('Unexpected synthetic provider request '+u.pathname);
  };
});
afterEach(() => {
  globalThis.fetch = originalFetch; console.warn = originalWarn;
  for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
  Object.assign(process.env, originalEnv);
});

const json = (path, data, extra = {}) => new Request(origin+path, {
  method:'POST', headers:{Origin:origin,Host:'learner.test','Content-Type':'application/json',...extra}, body:JSON.stringify(data),
});

test('forgot-password sends recovery email with fixed redirect and neutral answer', async () => {
  const response = await forgot(json('/api/auth/forgot-password', {email:'  Synthetic@Example.TEST '}));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  const recover = calls.find(c => c.path === '/auth/v1/recover');
  assert.equal(recover.body.email, 'synthetic@example.test');
  assert.equal(new URLSearchParams(recover.query).get('redirect_to'), origin+'/auth/reset');
  assert.ok(jar.has(getLearnerCookieName()+'-code-verifier'), 'PKCE verifier must be stored for the reset link');
  const body = await response.json();
  assert.equal(body.ok, true);

  // Unknown or failing accounts get the same answer (no enumeration), and email is never logged.
  recoverResult = {status:400, body:{code:'user_not_found', msg:'nope'}};
  const unknown = await forgot(json('/api/auth/forgot-password', {email:'other@example.test'}));
  assert.equal(unknown.status, 200);
  assert.deepEqual(await unknown.json(), body);
  assert.ok(!JSON.stringify(warnings).includes('example.test'));
});

test('forgot-password rejects foreign origin, bad input and maps rate limits', async () => {
  assert.equal((await forgot(json('/api/auth/forgot-password', {email:'a@b.co'}, {Origin:'https://evil.example'}))).status, 403);
  assert.equal((await forgot(json('/api/auth/forgot-password', {email:'not-an-email'}))).status, 400);
  assert.equal((await forgot(json('/api/auth/forgot-password', {email:'a@b.co', redirectTo:'https://evil.example'}))).status, 400);
  assert.equal(calls.length, 0);
  recoverResult = {status:429, body:{code:'over_email_send_rate_limit', msg:'slow down'}};
  const limited = await forgot(json('/api/auth/forgot-password', {email:'a@b.co'}));
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).error.code, 'RATE_LIMITED');
});

test('reset landing: PKCE code → session → form; token_hash passed on unconsumed; errors → request page', async () => {
  await forgot(json('/api/auth/forgot-password', {email:user.email}));
  const ok = await landing(new Request(origin+'/auth/reset?code=synthetic-code'));
  assert.equal(ok.status, 303);
  assert.equal(ok.headers.get('location'), origin+'/reset-password');
  assert.ok(jar.has(getLearnerCookieName()), 'recovery session must be persisted');

  const hash = await landing(new Request(origin+'/auth/reset?token_hash=abc_DEF-123&type=recovery'));
  assert.equal(hash.headers.get('location'), origin+'/reset-password?token_hash=abc_DEF-123');
  assert.equal(calls.filter(c => c.path === '/auth/v1/verify').length, 0, 'GET must not consume token');

  for (const q of ['?error=access_denied&error_code=otp_expired', '?token_hash=abc&type=signup', '?token_hash=bad%20hash&type=recovery', '']) {
    const r = await landing(new Request(origin+'/auth/reset'+q));
    assert.equal(r.headers.get('location'), origin+'/forgot-password?error=reset_link_invalid', q);
  }
});

test('reset-password updates password for a recovery session then signs out globally', async () => {
  await forgot(json('/api/auth/forgot-password', {email:user.email}));
  await landing(new Request(origin+'/auth/reset?code=synthetic-code'));
  const response = await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!'}));
  assert.equal(response.status, 200);
  const update = calls.find(c => c.path === '/auth/v1/user' && c.method === 'PUT');
  assert.equal(update.body.password, 'NewSynthetic123!');
  const logout = calls.find(c => c.path === '/auth/v1/logout');
  assert.equal(new URLSearchParams(logout.query).get('scope'), 'global');
  assert.ok(!jar.has(getLearnerCookieName()), 'session cookie must be cleared after reset');
});

test('reset-password with token_hash verifies the recovery OTP on POST', async () => {
  const response = await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!', tokenHash:'abc_DEF-123'}));
  assert.equal(response.status, 200);
  const verify = calls.find(c => c.path === '/auth/v1/verify');
  assert.equal(verify.body.token_hash, 'abc_DEF-123');
  assert.equal(verify.body.type, 'recovery');
  assert.ok(calls.some(c => c.path === '/auth/v1/user' && c.method === 'PUT'));
});

test('reset-password refuses without session, for non-learners, and on bad input', async () => {
  const noSession = await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!'}));
  assert.equal(noSession.status, 400);
  assert.equal((await noSession.json()).error.code, 'RESET_LINK_INVALID');

  await forgot(json('/api/auth/forgot-password', {email:user.email}));
  await landing(new Request(origin+'/auth/reset?code=synthetic-code'));
  identity = {ok:false,status:403,error:{code:'FORBIDDEN',message:'Không phải học viên'}};
  const teacher = await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!'}));
  assert.equal(teacher.status, 403);
  assert.ok(!calls.some(c => c.path === '/auth/v1/user' && c.method === 'PUT'), 'non-learner password must not change');

  identity = {ok:true,user:{id:user.id}};
  calls = [];
  assert.equal((await reset(json('/api/auth/reset-password', {password:'short'}))).status, 400);
  assert.equal((await reset(json('/api/auth/reset-password', {password:'x'.repeat(73)}))).status, 400);
  assert.equal((await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!', tokenHash:'bad hash'}))).status, 400);
  assert.equal((await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!'}, {Origin:'https://evil.example'}))).status, 403);
  assert.equal(calls.length, 0);
});

test('reset-password maps same_password from provider', async () => {
  await forgot(json('/api/auth/forgot-password', {email:user.email}));
  await landing(new Request(origin+'/auth/reset?code=synthetic-code'));
  updateResult = {status:422, body:{code:'same_password', msg:'same'}};
  const response = await reset(json('/api/auth/reset-password', {password:'NewSynthetic123!'}));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'SAME_PASSWORD');
  assert.ok(!calls.some(c => c.path === '/auth/v1/logout'));
});
