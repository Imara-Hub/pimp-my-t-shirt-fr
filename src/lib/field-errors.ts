import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toApiError } from './errors';

/**
 * Marks the form fields the API refused (BAD_USER_INPUT `details.fields`, named like the input:
 * `price`, `name.sw`) with `message`. Returns true when at least one field of this form was marked.
 */
export function markFieldErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
  message: string,
): boolean {
  const api = toApiError(error);
  if (api.code !== 'BAD_USER_INPUT' || !('fields' in api)) return false;
  let marked = false;
  for (const name of Object.keys(api.fields)) {
    // The API may name a nested part (`name.sw`) or the input (`input.price`).
    const field = fields.find((f) => f === name || name.endsWith(`.${f}`));
    if (field) {
      setError(field, { type: 'server', message });
      marked = true;
    }
  }
  return marked;
}
