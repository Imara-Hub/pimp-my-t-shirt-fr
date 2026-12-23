import type { ApolloClient } from '@apollo/client';
import {
  CompleteImageUploadDocument,
  RequestImageUploadDocument,
  type ImageUploadPurpose,
} from '@/graphql/generated/graphql';
import { ApiError, NetworkError } from '@/lib/errors';

/** What the API accepts for photos and the logo (checked again by the API after upload). */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/**
 * Uploads one image: the API gives a short-lived link, the browser PUTs the file to storage, then
 * the API checks the real file type and makes the WebP versions. Returns the ready upload.
 */
export async function uploadImage(client: ApolloClient, file: File, purpose: ImageUploadPurpose) {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type))
    throw new ApiError('INVALID_FILE_TYPE');
  if (file.size > MAX_IMAGE_BYTES) throw new ApiError('FILE_TOO_LARGE');
  const requested = await client.mutate({
    mutation: RequestImageUploadDocument,
    variables: {
      input: { purpose, contentType: file.type, size: file.size, fileName: file.name.slice(-200) },
    },
  });
  const target = requested.data!.requestImageUpload;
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
  const completed = await client.mutate({
    mutation: CompleteImageUploadDocument,
    variables: { uploadId: target.uploadId },
  });
  return completed.data!.completeImageUpload;
}
