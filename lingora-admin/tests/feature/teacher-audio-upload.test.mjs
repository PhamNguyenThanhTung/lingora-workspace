import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

mock.module('server-only', { exports: {} });

const { uploadTeacherLessonAudio, sniffAudioKind, MAX_AUDIO_BYTES } = await import('../../src/server/lessons/audio-upload.ts');
const { setPrivilegedSupabaseForTest } = await import('../../src/server/auth/privileged.ts');

const teacherId = '11111111-1111-4111-8111-111111111111';
const lessonId = '22222222-2222-4222-8222-222222222222';

const mp3 = () => Uint8Array.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3]);
const fileOf = (bytes) => ({ size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
const prismaWith = (found) => ({ lesson: { findFirst: async (args) => { prismaWith.last = args; return found ? { id: lessonId } : null; } } });

function fakeStorage({ error = null, publicBase = 'https://proj.supabase.co' } = {}) {
  const calls = [];
  setPrivilegedSupabaseForTest({
    storage: {
      from: (bucket) => ({
        upload: async (path, body, opts) => { calls.push({ bucket, path, body, opts }); return { error }; },
        getPublicUrl: (path) => ({ data: { publicUrl: `${publicBase}/storage/v1/object/public/${bucket}/${path}` } }),
      }),
    },
  });
  return calls;
}

test('sniffAudioKind detects mp3/wav/ogg by content and rejects others', () => {
  assert.equal(sniffAudioKind(mp3()).ext, 'mp3');
  assert.equal(sniffAudioKind(Uint8Array.from([0xff, 0xfb, 0x90, 0, 0, 0, 0, 0, 0, 0, 0, 0])).ext, 'mp3');
  assert.equal(sniffAudioKind(new TextEncoder().encode('RIFF....WAVEfmt ')).ext, 'wav');
  assert.equal(sniffAudioKind(new TextEncoder().encode('OggS\0\0\0\0\0\0\0\0')).ext, 'ogg');
  assert.equal(sniffAudioKind(new TextEncoder().encode('<script>alert(1)</script>')), null);
});

test('uploads an assigned teacher mp3 and returns a valid public URL', async () => {
  const calls = fakeStorage();
  const res = await uploadTeacherLessonAudio(teacherId, lessonId, fileOf(mp3()), prismaWith(true));
  assert.equal(res.status, 201);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].bucket, 'lingora-media');
  assert.match(calls[0].path, new RegExp(`^audio/teacher/${lessonId}/[0-9a-f-]{36}\\.mp3$`));
  assert.equal(calls[0].opts.contentType, 'audio/mpeg');
  assert.equal(calls[0].opts.upsert, false);
  assert.ok(res.data.url.endsWith(calls[0].path));
  assert.equal(prismaWith.last.where.assignment.currentTeacherId, teacherId);
});

test('rejects unassigned lesson, bad type, empty and oversize without touching storage', async () => {
  const calls = fakeStorage();
  assert.equal((await uploadTeacherLessonAudio(teacherId, lessonId, fileOf(mp3()), prismaWith(false))).status, 404);
  assert.equal((await uploadTeacherLessonAudio(teacherId, lessonId, fileOf(new TextEncoder().encode('not audio at all')), prismaWith(true))).status, 415);
  assert.equal((await uploadTeacherLessonAudio(teacherId, lessonId, { size: 0, arrayBuffer: async () => new ArrayBuffer(0) }, prismaWith(true))).status, 400);
  assert.equal((await uploadTeacherLessonAudio(teacherId, lessonId, { size: MAX_AUDIO_BYTES + 1, arrayBuffer: async () => new ArrayBuffer(0) }, prismaWith(true))).status, 413);
  assert.equal((await uploadTeacherLessonAudio(teacherId, 'not-a-uuid', fileOf(mp3()), prismaWith(true))).status, 400);
  assert.equal(calls.length, 0);
});

test('maps storage failure to 502', async () => {
  fakeStorage({ error: { message: 'boom' } });
  const res = await uploadTeacherLessonAudio(teacherId, lessonId, fileOf(mp3()), prismaWith(true));
  assert.equal(res.status, 502);
  assert.equal(res.error.code, 'UPLOAD_FAILED');
});

test('rejects an unusable public URL before uploading, leaving no orphan object', async () => {
  const calls = fakeStorage({ publicBase: 'http://localhost:54321' });
  const res = await uploadTeacherLessonAudio(teacherId, lessonId, fileOf(mp3()), prismaWith(true));
  assert.equal(res.status, 502);
  assert.equal(res.error.code, 'UPLOAD_FAILED');
  assert.equal(calls.length, 0);
});

test('audio route rejects cross-site uploads before authenticating or reading the body', async () => {
  let cookiesRead = false;
  mock.module('next/headers.js', { namedExports: { cookies: async () => { cookiesRead = true; return { getAll: () => [] }; } } });
  const { POST } = await import('../../src/app/api/teacher/lessons/[lessonId]/audio/route.ts');
  const calls = fakeStorage();
  const url = `http://admin.lingora.test/api/teacher/lessons/${lessonId}/audio`;
  for (const headers of [
    { host: 'admin.lingora.test', origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' },
    { host: 'admin.lingora.test' },
  ]) {
    const res = await POST(new Request(url, { method: 'POST', headers, body: 'x' }), { params: Promise.resolve({ lessonId }) });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error.code, 'FORBIDDEN_ORIGIN');
  }
  assert.equal(cookiesRead, false);
  assert.equal(calls.length, 0);
});

test('audio route refuses an oversize or length-less upload before buffering the body', async () => {
  // next/headers.js is already mocked by the previous test; authentication is stubbed to an active teacher.
  const authUrl = new URL('../../src/server/auth/index.ts', import.meta.url).href;
  mock.module(authUrl, {
    exports: {
      validateSameOrigin: () => true,
      buildAuthResponseHeaders: (h) => new Headers(h),
      verifyStaffIdentity: async () => ({ ok: true, account: { id: teacherId, role: 'TEACHER', status: 'ACTIVE' } }),
    },
  });
  const { POST } = await import('../../src/app/api/teacher/lessons/[lessonId]/audio/route.ts?size-guard');
  const { MAX_AUDIO_REQUEST_BYTES } = await import('../../src/server/lessons/audio-limits.ts');
  const url = `http://admin.lingora.test/api/teacher/lessons/${lessonId}/audio`;

  const send = async (headers) => {
    let bodyRead = false;
    const request = new Request(url, { method: 'POST', headers, body: 'x' });
    request.formData = async () => { bodyRead = true; throw new Error('must not buffer'); };
    const res = await POST(request, { params: Promise.resolve({ lessonId }) });
    return { status: res.status, code: (await res.json()).error.code, bodyRead };
  };

  const tooBig = await send({ 'content-length': String(MAX_AUDIO_REQUEST_BYTES + 1) });
  assert.deepEqual(tooBig, { status: 413, code: 'FILE_TOO_LARGE', bodyRead: false });

  const noLength = await send({});
  assert.deepEqual(noLength, { status: 411, code: 'LENGTH_REQUIRED', bodyRead: false });

  const ok = await send({ 'content-length': String(MAX_AUDIO_BYTES) });
  assert.equal(ok.bodyRead, true);
  assert.equal(ok.code, 'INVALID_BODY');
});
