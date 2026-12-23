import { ApiError, NetworkError } from '@/lib/errors';

/** Where the API says to send a file (a short-lived storage link). */
export interface UploadTargetLike {
  url: string;
  method: string;
  headers: readonly { name: string; value: string }[];
}

/** The same checks the API makes first, so a wrong file fails at once (the API checks again). */
export function checkFile(file: File, types: readonly string[], maxBytes: number): void {
  if (!types.includes(file.type)) throw new ApiError('INVALID_FILE_TYPE');
  if (file.size > maxBytes) throw new ApiError('FILE_TOO_LARGE');
}

/** Sends the file's bytes to storage, exactly as the API asked. */
export async function putFile(target: UploadTargetLike, file: File): Promise<void> {
  let response: Response;
  try {
    response = await fetch(target.url, {
      method: target.method,
      // The browser sets Content-Length itself (the file must be exactly the declared size).
      headers: Object.fromEntries(
        target.headers
          .filter((h) => h.name.toLowerCase() !== 'content-length')
          .map((h) => [h.name, h.value]),
      ),
      body: file,
    });
  } catch (error) {
    throw new NetworkError(error);
  }
  if (!response.ok) throw new ApiError('UPLOAD_NOT_RECEIVED');
}
