import type { ApolloClient } from '@apollo/client';
import { checkFile, putFile } from '@/features/admin-uploads/put-file';
import {
  CompletePreviewUploadDocument,
  RequestPreviewUploadDocument,
} from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';

/** What the API accepts for a quote preview (CUSTOM_PREVIEW): kept private, original unchanged. */
export const PREVIEW_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const MAX_PREVIEW_BYTES = 20 * 1024 * 1024;

/** Uploads a preview to the private bucket and has the API check its real type. Returns its id. */
export async function uploadPreview(client: ApolloClient, file: File): Promise<string> {
  checkFile(file, PREVIEW_TYPES, MAX_PREVIEW_BYTES);
  const requested = await client.mutate({
    mutation: RequestPreviewUploadDocument,
    variables: {
      input: { contentType: file.type, size: file.size, fileName: file.name.slice(-200) },
    },
  });
  const target = requested.data?.requestPreviewUpload;
  if (!target) throw new ApiError('UPLOAD_NOT_RECEIVED');
  await putFile(target, file);
  const completed = await client.mutate({
    mutation: CompletePreviewUploadDocument,
    variables: { uploadId: target.uploadId },
  });
  return completed.data!.completePreviewUpload.id;
}
