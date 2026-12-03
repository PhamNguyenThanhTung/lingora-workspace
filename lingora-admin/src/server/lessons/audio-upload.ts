import { randomUUID } from 'node:crypto';
import { getProductPrisma } from '../db/index.js';
import { getPrivilegedSupabaseClient } from '../auth/privileged.ts';
import { isValidAudioReferenceUrl } from './vocabulary-candidates.ts';
import { isValidUuid, type ApiErrorEnvelope } from '../frameworks/index.ts';

export const AUDIO_BUCKET = 'lingora-media';
/** Vercel serverless request bodies are capped at 4.5 MB, so stay below that. */
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

export type AudioKind = { ext: 'mp3' | 'wav' | 'ogg'; contentType: string };

/**
 * Detects the audio container from file content, never from the client-supplied
 * name or MIME type. Returns null for anything that is not MP3, WAV or Ogg.
 */
export function sniffAudioKind(bytes: Uint8Array): AudioKind | null {
  if (bytes.length < 12) return null;
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) {
    return { ext: 'mp3', contentType: 'audio/mpeg' };
  }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') {
    return { ext: 'wav', contentType: 'audio/wav' };
  }
  if (ascii(0, 4) === 'OggS') {
    return { ext: 'ogg', contentType: 'audio/ogg' };
  }
  return null;
}

type Result = { status: number; data?: { url: string }; error?: ApiErrorEnvelope['error'] };

function fail(status: number, code: string, message: string): Result {
  return { status, error: { code, message } };
}

export async function uploadTeacherLessonAudio(
  teacherAccountId: string,
  lessonId: string,
  file: { size: number; arrayBuffer(): Promise<ArrayBuffer> },
  prismaClient?: any
): Promise<Result> {
  if (!isValidUuid(lessonId)) {
    return fail(400, 'INVALID_ID', 'Mã định danh bài học không đúng định dạng UUID.');
  }
  if (file.size <= 0) {
    return fail(400, 'EMPTY_FILE', 'Tệp âm thanh trống.');
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return fail(413, 'FILE_TOO_LARGE', 'Tệp âm thanh vượt quá 4 MB. Hãy nén hoặc cắt ngắn rồi thử lại.');
  }

  const prisma = prismaClient || getProductPrisma();
  try {
    const lesson = await prisma.lesson.findFirst({
      where: {
        id: lessonId.toLowerCase(),
        assignment: { currentTeacherId: teacherAccountId.toLowerCase() },
      },
      select: { id: true },
    });
    if (!lesson) {
      return fail(404, 'LESSON_NOT_FOUND', 'Bài học không tồn tại hoặc không được phân công cho bạn.');
    }
  } catch {
    return fail(503, 'SERVICE_UNAVAILABLE', 'Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffAudioKind(bytes);
  if (!kind) {
    return fail(415, 'UNSUPPORTED_AUDIO', 'Chỉ hỗ trợ tệp MP3, WAV hoặc OGG.');
  }

  const storage = getPrivilegedSupabaseClient();
  if (!storage) {
    return fail(503, 'STORAGE_UNAVAILABLE', 'Kho lưu trữ âm thanh chưa được cấu hình.');
  }

  const path = `audio/teacher/${lessonId.toLowerCase()}/${randomUUID()}.${kind.ext}`;
  const bucket = storage.storage.from(AUDIO_BUCKET);
  // getPublicUrl only formats a string, so validate it before uploading: a URL the
  // lesson content would reject must not leave an unreferenced object in the bucket.
  const url = bucket.getPublicUrl(path).data.publicUrl;
  if (!isValidAudioReferenceUrl(url)) {
    return fail(502, 'UPLOAD_FAILED', 'Kho lưu trữ trả về liên kết không hợp lệ.');
  }

  const { error } = await bucket.upload(path, bytes, {
    contentType: kind.contentType,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) {
    return fail(502, 'UPLOAD_FAILED', 'Không tải được tệp lên kho lưu trữ. Vui lòng thử lại.');
  }
  return { status: 201, data: { url } };
}
