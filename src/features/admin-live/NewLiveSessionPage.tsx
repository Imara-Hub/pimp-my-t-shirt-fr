'use client';

import { useMutation } from '@apollo/client/react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { notifySuccess } from '@/components/Toaster';
import { RedirectTo } from '@/components/admin/RedirectTo';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CreateLiveSessionDocument, LiveSessionsDocument } from '@/graphql/generated/graphql';
import { LiveForm } from './LiveForm';

/** The old "new session" page: the form now opens as a dialog on the sessions list. */
export function NewLiveSessionPage() {
  return <RedirectTo path="/live?new=1" />;
}

/** Creates a session, then opens its page. */
export function NewLiveSessionForm() {
  const t = useTranslations('live');
  const href = useAdminHref();
  const router = useRouter();
  const [create] = useMutation(CreateLiveSessionDocument, {
    refetchQueries: [LiveSessionsDocument],
  });
  return (
    <LiveForm
      submitLabel={t('create')}
      onSave={async (input) => {
        const { data } = await create({ variables: { input } });
        if (data) {
          notifySuccess(t('created'));
          router.push(href(`/live/${data.createLiveSession.id}`));
        }
      }}
    />
  );
}
