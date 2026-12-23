'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { notifySuccess } from '@/components/Toaster';
import { errorCodeOf } from '@/lib/errors';
import { markFieldErrors } from '@/lib/field-errors';
import { useErrorText } from '@/lib/use-error-text';

/** Every field path in a form's values (`name.sw`, `price`, `products.0.livePrice`). */
export function pathsOf(values: unknown, prefix = ''): string[] {
  if (!values || typeof values !== 'object') return prefix ? [prefix] : [];
  // Lists too: the API names a refused list item by its index, like react-hook-form.
  return Object.entries(values).flatMap(([key, value]) =>
    pathsOf(value, prefix ? `${prefix}.${key}` : key),
  );
}

/**
 * Submits a form to the API. A refused field (BAD_USER_INPUT) is marked on the form; an error code
 * listed in `codeFields` (e.g. SLUG_TAKEN) is shown under its field; anything else above the form.
 */
export function useApiForm<TIn extends FieldValues, TOut>(
  form: UseFormReturn<TIn, unknown, TOut>,
  { codeFields = {}, success }: { codeFields?: Record<string, Path<TIn>>; success?: string } = {},
) {
  const errorText = useErrorText();
  const tf = useTranslations('form');
  const [failure, setFailure] = useState<string | null>(null);
  const onSubmit = useCallback(
    (task: (values: TOut) => Promise<void>) =>
      form.handleSubmit(async (values) => {
        setFailure(null);
        try {
          await task(values);
          if (success) notifySuccess(success);
        } catch (error) {
          const field = codeFields[errorCodeOf(error)];
          if (field) {
            form.setError(field, { type: 'server', message: errorText(error) });
            return;
          }
          const fields = pathsOf(form.getValues()) as Path<TIn>[];
          markFieldErrors(error, fields, form.setError, tf('checkField'));
          setFailure(errorText(error));
        }
      }),
    [form, codeFields, success, errorText, tf],
  );
  return { failure, setFailure, onSubmit };
}

/** A button's API call (publish, switch off...): its error, and a "done" message. */
export function useApiAction() {
  const errorText = useErrorText();
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const run = useCallback(
    async (task: () => Promise<unknown>, success?: string): Promise<boolean> => {
      setFailure(null);
      setPending(true);
      try {
        await task();
        if (success) notifySuccess(success);
        return true;
      } catch (error) {
        setFailure(errorText(error));
        return false;
      } finally {
        setPending(false);
      }
    },
    [errorText],
  );
  return { run, pending, failure, clear: useCallback(() => setFailure(null), []) };
}
