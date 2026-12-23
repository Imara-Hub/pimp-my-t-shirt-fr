'use client';

import { Button, Heading, Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { errorCodeOf } from '@/lib/errors';
import { useErrorText } from '@/lib/use-error-text';
import { authApi } from './api';
import { changePasswordSchema } from './form-schemas';
import { PASSWORD_MIN_LENGTH } from './password-rules';
import { useSession, useSessionManager } from './SessionProvider';
import { useFormTexts } from './use-form-texts';

/**
 * Change password: forced after a temporary one (the dashboard opens once it is done), or by
 * choice. The API ends every other session of this person.
 */
export function ChangePasswordForm() {
  const t = useTranslations('auth');
  const texts = useFormTexts();
  const schema = useMemo(() => changePasswordSchema(texts), [texts]);
  const session = useSessionManager();
  const state = useSession();
  const errorText = useErrorText();
  const href = useAdminHref();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const forced = state.status === 'signedIn' && state.staff.mustChangePassword;

  const submit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    setFailure(null);
    setDone(false);
    try {
      const token = await session.getAccessToken();
      if (!token) return; // the gate sends a signed-out visitor to the login page
      const payload = await authApi.changePassword({ currentPassword, newPassword }, token);
      form.reset();
      session.signIn(payload);
      // After a temporary password the dashboard opens; otherwise stay and confirm.
      if (forced) router.replace(href('/'));
      else setDone(true);
    } catch (error) {
      const code = errorCodeOf(error);
      if (code === 'INVALID_CREDENTIALS') {
        return form.setError('currentPassword', {
          type: 'server',
          message: t('password.wrongCurrent'),
        });
      }
      if (code === 'WEAK_PASSWORD') {
        return form.setError('newPassword', { type: 'server', message: errorText(error) });
      }
      setFailure(errorText(error));
    }
  });

  const { errors, isSubmitting } = form.formState;
  return (
    <Stack gap="6" maxW="md">
      <Stack gap="1">
        <Heading as="h1" size="lg">
          {t('password.title')}
        </Heading>
        <Text color="fg.muted">{forced ? t('password.forced') : t('password.intro')}</Text>
      </Stack>
      <form onSubmit={submit} noValidate>
        <Stack gap="4">
          {failure ? <FormAlert>{failure}</FormAlert> : null}
          {done ? <FormAlert status="success">{t('password.done')}</FormAlert> : null}
          <FormField
            label={t('password.current')}
            type="password"
            autoComplete="current-password"
            required
            error={errors.currentPassword?.message}
            {...form.register('currentPassword')}
          />
          <FormField
            label={t('password.new')}
            type="password"
            autoComplete="new-password"
            required
            hint={t('fields.passwordHint', { min: PASSWORD_MIN_LENGTH })}
            error={errors.newPassword?.message}
            {...form.register('newPassword')}
          />
          <FormField
            label={t('password.confirm')}
            type="password"
            autoComplete="new-password"
            required
            error={errors.confirmPassword?.message}
            {...form.register('confirmPassword')}
          />
          <Button type="submit" loading={isSubmitting} alignSelf="start">
            {t('password.submit')}
          </Button>
        </Stack>
      </form>
    </Stack>
  );
}
