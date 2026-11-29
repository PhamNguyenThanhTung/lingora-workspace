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

function fakeStorage({ error = null } = {}) {
  const calls = [];
  setPrivilegedSupabaseForTest({
    storage: {
      from: (bucket) => ({
        upload: async (path, body, opts) => { calls.push({ bucket, path, body, opts }); return { error }; },
        getPublicUrl: (path) => ({ data: { publicUrl: `https://proj.supabase.co/storage/v1/object/public/${bucket}/${path}` } }),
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
