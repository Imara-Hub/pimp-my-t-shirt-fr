'use client';

import { SimpleGrid } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { FieldErrors, FieldValues, Path, UseFormRegister } from 'react-hook-form';
import { FormField } from '@/components/FormField';
import { TextareaField } from './fields';

/** One customer-facing text in Swahili and English (`<name>.sw`, `<name>.en`). */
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
  const t = useTranslations('ui');
  // `name` may be a path into a list (`sections.0.body`): follow it to that field's errors.
  const fieldErrors = name
    .split('.')
    .reduce<unknown>((at, key) => (at as Record<string, unknown> | undefined)?.[key], errors) as
    { sw?: { message?: string }; en?: { message?: string } } | undefined;
  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
      {(['sw', 'en'] as const).map((lang) => {
        const props = {
          ...register(`${name}.${lang}` as Path<T>),
          label: `${label} (${t(`lang.${lang}`)})`,
          error: fieldErrors?.[lang]?.message,
          required,
          lang,
        };
        return multiline ? (
          <TextareaField key={lang} {...props} />
        ) : (
          <FormField key={lang} {...props} />
        );
      })}
    </SimpleGrid>
  );
}
