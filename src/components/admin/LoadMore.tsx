'use client';

import { Button, Center } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

/** "Load more" under a cursor-paged list. */
export function LoadMore({
  pageInfo,
  onMore,
}: {
  pageInfo: { hasNextPage: boolean; endCursor?: string | null } | undefined;
  onMore: (after: string) => Promise<unknown>;
}) {
  const t = useTranslations('ui');
  const [loading, setLoading] = useState(false);
  if (!pageInfo?.hasNextPage || !pageInfo.endCursor) return null;
  const after = pageInfo.endCursor;
  return (
    <Center pt="4">
      <Button
        variant="outline"
        size="sm"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          try {
            await onMore(after);
          } finally {
            setLoading(false);
          }
        }}
      >
        {t('loadMore')}
      </Button>
    </Center>
  );
}
