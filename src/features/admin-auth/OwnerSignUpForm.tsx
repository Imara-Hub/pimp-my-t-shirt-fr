'use client';

import { Button, Link, Stack } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { PageSpinner } from '@/components/PageSpinner';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { AuthCard } from '@/features/admin-shell/AuthCard';
import { errorCodeOf } from '@/lib/errors';
import { useErrorText } from '@/lib/use-error-text';
import { authApi } from './api';
import { markFieldErrors } from '@/lib/field-errors';
import { signUpSchema } from './form-schemas';
import { PASSWORD_MIN_LENGTH } from './password-rules';
import { useSessionManager } from './SessionProvider';
import { useFormTexts } from '@/lib/form/texts';
import { useOwnerSignUpOpen } from './use-owner-sign-up-open';

const FIELDS = ['name', 'email', 'password', 'setupToken'] as const;

/** The one-time sign-up of the shop owner; closed for good once an owner exists. */
export function OwnerSignUpForm() {
  const t = useTranslations('auth');
  const tf = useTranslations('form');
  const texts = useFormTexts();
  const schema = useMemo(() => signUpSchema(texts), [texts]);
  const session = useSessionManager();
  const href = useAdminHref();
  const errorText = useErrorText();
  const asked = useOwnerSignUpOpen();
  // Closed after an OWNER_EXISTS answer (someone else signed up meanwhile).
  const [closed, setClosed] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '', setupToken: '' },
  });

  const submit = form.handleSubmit(async ({ name, email, password, setupToken }) => {
    setFailure(null);
    try {
      session.signIn(
        await authApi.signUpOwner({ name, email, password, setupToken: setupToken || null }),
      );
    } catch (error) {
      const code = errorCodeOf(error);
      if (code === 'OWNER_EXISTS') return setClosed(true);
      if (code === 'SETUP_TOKEN_INVALID') {
        return form.setError('setupToken', { type: 'server', message: errorText(error) });
      }
      if (code === 'WEAK_PASSWORD') {
        return form.setError('password', { type: 'server', message: errorText(error) });
      }
      if (markFieldErrors(error, FIELDS, form.setError, tf('checkField'))) return;
      setFailure(errorText(error));
    }
  });

  // If the API could not say, show the form: submitting tells what is wrong.
  const open = asked.error ? true : asked.open;
  if (open === null) return <PageSpinner />;
  if (!open || closed) {
    return (
      <AuthCard title={t('setup.title')}>
        <Stack gap="4">
          <FormAlert status="info">{t('setup.closed')}</FormAlert>
          <Link asChild color="brand.fg">
            <NextLink href={href('/login')}>{t('setup.toLogin')}</NextLink>
          </Link>
        </Stack>
      </AuthCard>
    );
  }

  const { errors, isSubmitting } = form.formState;
  return (
    <AuthCard title={t('setup.title')} intro={t('setup.intro')}>
      <form onSubmit={submit} noValidate>
        <Stack gap="4">
          {failure || asked.error ? (
            <FormAlert>{failure ?? errorText(asked.error)}</FormAlert>
          ) : null}
          <FormField
            label={t('fields.name')}
            autoComplete="name"
            required
            error={errors.name?.message}
            {...form.register('name')}
          />
          <FormField
            label={t('fields.email')}
            type="email"
            autoComplete="username"
            required
            error={errors.email?.message}
            {...form.register('email')}
          />
          <FormField
            label={t('fields.password')}
            type="password"
            autoComplete="new-password"
            required
            hint={t('fields.passwordHint', { min: PASSWORD_MIN_LENGTH })}
            error={errors.password?.message}
            {...form.register('password')}
          />
          <FormField
            label={t('fields.confirmPassword')}
            type="password"
            autoComplete="new-password"
            required
            error={errors.confirmPassword?.message}
            {...form.register('confirmPassword')}
          />
          <FormField
            label={t('setup.setupToken')}
            type="password"
            autoComplete="off"
            hint={t('setup.setupTokenHint')}
            error={errors.setupToken?.message}
            {...form.register('setupToken')}
          />
          <Button type="submit" loading={isSubmitting}>
            {t('setup.submit')}
          </Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
