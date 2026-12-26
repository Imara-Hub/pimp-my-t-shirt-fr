'use client';

import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form';
import { FormField } from '@/components/FormField';
import { TextareaField } from './fields';

/**
 * One customer-facing text, typed once in either language (`<name>.sw`; the form's schema sends it
 * for both languages until translation comes).
 */
export function LocalizedFields<T extends FieldValues>({
  name,
  label,
  register,
  errors,
  required,
  multiline,
}: {
  name: string;
  label: string;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  required?: boolean;
  multiline?: boolean;
}) {
  // `name` may be a path into a list (`sections.0.body`): follow it to that field's errors.
  const fieldErrors = name
    .split('.')
    .reduce<unknown>((at, key) => (at as Record<string, unknown> | undefined)?.[key], errors) as
    { sw?: { message?: string } } | undefined;
  const props = {
    ...register(`${name}.sw` as Path<T>),
    label,
    error: fieldErrors?.sw?.message,
    required,
  };
  return multiline ? <TextareaField {...props} /> : <FormField {...props} />;
}
