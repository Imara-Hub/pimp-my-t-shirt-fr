import type { ApolloClient } from '@apollo/client';
import type { ImageUploadPurpose } from '@/graphql/generated/graphql';
import { uploadImage } from './upload-image';

/**
 * What a form does with an image: keep the saved one (undefined), remove it (null) or use a newly
 * chosen file. The file is uploaded only when the form is saved.
 */
export type ImageChange = File | null | undefined;

/** The upload id to send: a new upload's id, null to remove, undefined to leave the image alone. */
export async function applyImageChange(
  client: ApolloClient,
  change: ImageChange,
  purpose: ImageUploadPurpose,
): Promise<string | null | undefined> {
  if (change === undefined || change === null) return change;
  return (await uploadImage(client, change, purpose)).id;
}
