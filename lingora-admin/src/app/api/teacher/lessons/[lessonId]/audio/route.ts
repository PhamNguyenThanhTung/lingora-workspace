import { cookies } from 'next/headers.js';
import {
  verifyStaffIdentity,
  validateSameOrigin,
  buildAuthResponseHeaders,
} from '../../../../../../server/auth/index.ts';
import { isValidUuid } from '../../../../../../server/lessons/index.ts';
import { uploadTeacherLessonAudio } from '../../../../../../server/lessons/audio-upload.ts';
import { AUDIO_TOO_LARGE_MESSAGE, MAX_AUDIO_REQUEST_BYTES } from '../../../../../../server/lessons/audio-limits.ts';

export const dynamic = 'force-dynamic';

function err(status: number, code: string, message: string, headers: HeadersInit) {
  return Response.json({ error: { code, message } }, { status, headers });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const defaultHeaders = { 'Cache-Control': 'no-store, private' };
  const refreshedHeaders = new Headers();

  // multipart/form-data is a CORS-simple request, so without this check a third-party
  // page could upload into the public media bucket with the teacher's cookies.
  if (!validateSameOrigin(request)) {
    return err(403, 'FORBIDDEN_ORIGIN', 'Yêu cầu bị từ chối do nguồn gốc (Origin) không hợp lệ.', defaultHeaders);
  }

  const { lessonId } = await params;
  if (!isValidUuid(lessonId)) {
    return err(400, 'INVALID_ID', 'Mã định danh bài học không đúng định dạng UUID.', defaultHeaders);
  }

  const cookieStore = await cookies();
  const authResult = await verifyStaffIdentity({
    cookieStore,
    requiredRole: 'TEACHER',
    responseHeaders: refreshedHeaders,
  });

  const responseHeaders = buildAuthResponseHeaders(defaultHeaders);
  refreshedHeaders.forEach((val, key) => responseHeaders.set(key, val));

  if (!authResult.ok) {
    return Response.json({ error: authResult.error }, { status: authResult.status, headers: responseHeaders });
  }
  if (authResult.account.role !== 'TEACHER') {
    return err(403, 'FORBIDDEN', 'Chỉ giáo viên mới có quyền tải âm thanh lên.', responseHeaders);
  }
  if (authResult.account.status !== 'ACTIVE') {
    return err(403, 'ACCOUNT_INACTIVE', 'Tài khoản đang chờ duyệt hoặc đã bị vô hiệu hóa.', responseHeaders);
  }

  // formData() buffers the whole body, so reject oversize uploads from the declared length first.
  // Browsers always send Content-Length for a FormData body; a missing one is refused rather than buffered.
  const declaredLength = Number(request.headers.get('content-length'));
  if (!Number.isFinite(declaredLength) || declaredLength <= 0) {
    return err(411, 'LENGTH_REQUIRED', 'Yêu cầu tải lên phải có độ dài nội dung (Content-Length).', responseHeaders);
  }
  if (declaredLength > MAX_AUDIO_REQUEST_BYTES) {
    return err(413, 'FILE_TOO_LARGE', AUDIO_TOO_LARGE_MESSAGE, responseHeaders);
  }

  let file: FormDataEntryValue | null = null;
  try {
    file = (await request.formData()).get('file');
  } catch {
    return err(400, 'INVALID_BODY', 'Yêu cầu phải là multipart/form-data có trường "file".', responseHeaders);
  }
  if (!file || typeof file === 'string') {
    return err(400, 'MISSING_FILE', 'Thiếu tệp âm thanh.', responseHeaders);
  }

  const result = await uploadTeacherLessonAudio(authResult.account.id, lessonId, file);
  if (result.error) {
    return Response.json({ error: result.error }, { status: result.status, headers: responseHeaders });
  }
  return Response.json(result.data, { status: result.status, headers: responseHeaders });
}
