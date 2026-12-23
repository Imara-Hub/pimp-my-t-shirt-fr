'use client';

import { Button, Stack } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { AuthCard } from '@/features/admin-shell/AuthCard';
import { useErrorText } from '@/lib/use-error-text';
import { authApi } from './api';
import { loginSchema } from './form-schemas';
import { useSession, useSessionManager } from './SessionProvider';
import { useFormTexts } from './use-form-texts';
import { useOwnerSignUpOpen } from './use-owner-sign-up-open';

export function LoginForm() {
  const t = useTranslations('auth');
  const texts = useFormTexts();
  const schema = useMemo(() => loginSchema(texts), [texts]);
  const session = useSessionManager();
  const state = useSession();
  const href = useAdminHref();
  const router = useRouter();
  const errorText = useErrorText();
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  // Before the owner has signed up there is no one to log in: go to the one-time sign-up.
  const { open: signUpOpen } = useOwnerSignUpOpen();
  useEffect(() => {
    if (signUpOpen) router.replace(href('/setup'));
  }, [signUpOpen, router, href]);

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    try {
      session.signIn(await authApi.login(values));
    } catch (error) {
      setFailure(errorText(error));
    }
  });

  const reason = state.status === 'signedOut' ? state.reason : null;
  const { errors, isSubmitting } = form.formState;
  return (
    <AuthCard title={t('login.title')} intro={t('login.intro')}>
      <form onSubmit={submit} noValidate>
        <Stack gap="4">
          {failure ? <FormAlert>{failure}</FormAlert> : null}
          {!failure && reason ? (
            <FormAlert status={reason === 'LOGGED_OUT' ? 'info' : 'warning'}>
              {t(`signedOut.${reason}`)}
            </FormAlert>
          ) : null}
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
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...form.register('password')}
          />
          <Button type="submit" loading={isSubmitting}>
            {t('login.submit')}
          </Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
