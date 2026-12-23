'use client';

import { useMutation } from '@apollo/client/react';
import { Stack } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { notifySuccess } from '@/components/Toaster';
import { PageHeader } from '@/components/admin/PageHeader';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CreateLiveSessionDocument, LiveSessionsDocument } from '@/graphql/generated/graphql';
import { LiveForm } from './LiveForm';

export function NewLiveSessionPage() {
  const t = useTranslations('live');
  const href = useAdminHref();
  const router = useRouter();
  const [create] = useMutation(CreateLiveSessionDocument, {
    refetchQueries: [LiveSessionsDocument],
  });
  return (
    <Stack gap="6">
      <PageHeader
        title={t('add')}
        intro={t('newIntro')}
        back={{ href: href('/live'), label: t('title') }}
      />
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
    </Stack>
  );
}
