import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/errors';

/**
 * Marks the form fields the API refused (BAD_USER_INPUT `details.fields`) with `message`. Returns
 * true when at least one field of this form was marked.
 */
export function markFieldErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
  message: string,
): boolean {
  if (!(error instanceof ApiError) || error.code !== 'BAD_USER_INPUT') return false;
  let marked = false;
  for (const name of Object.keys(error.fields)) {
    const field = fields.find((f) => f === name);
    if (field) {
      setError(field, { type: 'server', message });
      marked = true;
    }
  }
  return marked;
}
