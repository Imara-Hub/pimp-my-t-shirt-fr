import type { ApolloClient } from '@apollo/client';
import {
  CompleteImageUploadDocument,
  RequestImageUploadDocument,
  type ImageUploadPurpose,
} from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { checkFile, putFile } from './put-file';

/** What the API accepts for photos and the logo (checked again by the API after upload). */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/**
 * Uploads one image: the API gives a short-lived link, the browser PUTs the file to storage, then
 * the API checks the real file type and makes the WebP versions. Returns the ready upload.
 */
export async function uploadImage(client: ApolloClient, file: File, purpose: ImageUploadPurpose) {
  checkFile(file, IMAGE_TYPES, MAX_IMAGE_BYTES);
  const requested = await client.mutate({
    mutation: RequestImageUploadDocument,
    variables: {
      input: { purpose, contentType: file.type, size: file.size, fileName: file.name.slice(-200) },
    },
  });
  const target = requested.data?.requestImageUpload;
  if (!target) throw new ApiError('UPLOAD_NOT_RECEIVED');
  await putFile(target, file);
  const completed = await client.mutate({
    mutation: CompleteImageUploadDocument,
    variables: { uploadId: target.uploadId },
  });
  return completed.data!.completeImageUpload;
}
