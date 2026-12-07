/** Vercel serverless request bodies are capped at 4.5 MB, so stay below that. Shared by the route and the editor. */
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

/** Room for the multipart boundary and part headers around the file itself. */
export const MAX_AUDIO_REQUEST_BYTES = MAX_AUDIO_BYTES + 64 * 1024;

export const AUDIO_TOO_LARGE_MESSAGE = 'Tệp âm thanh vượt quá 4 MB. Hãy nén hoặc cắt ngắn rồi thử lại.';
