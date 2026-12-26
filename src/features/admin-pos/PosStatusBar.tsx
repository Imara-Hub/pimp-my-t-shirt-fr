'use client';

import { useMutation } from '@apollo/client/react';
import { Box, Button, Flex, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { FormAlert } from '@/components/FormAlert';
import { SyncFromPosDocument } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useApiAction } from '@/lib/form/use-api-form';
import { usePosStatus } from './use-pos-status';

/**
 * While the POS is connected: where products, prices and stock come from, the last read, "Sync
 * now", and the steps of online orders that have not reached the POS or that it refused.
 */
export function PosStatusBar({ note }: { note?: string }) {
  const t = useTranslations('pos');
  const when = useDateTime();
  const status = usePosStatus({ poll: true });
  const action = useApiAction();
  // Every query on the page is read again, so new or changed POS products show at once.
  const [sync] = useMutation(SyncFromPosDocument, { refetchQueries: 'active' });
  if (!status?.connected) return null;
  const warn = Boolean(status.lastError) || status.failedCalls > 0;
  return (
    <Box
      mb="5"
      p="4"
      rounded="xl"
      borderWidth="1px"
      borderColor={warn ? 'orange.muted' : 'border.muted'}
      bg={warn ? 'orange.subtle' : 'bg.subtle'}
      role="status"
    >
      <Flex
        gap="3"
        align={{ base: 'start', md: 'center' }}
        direction={{ base: 'column', md: 'row' }}
      >
        <Stack gap="1" flex="1" fontSize="sm">
          <Text fontWeight="semibold">{note ?? t('bar')}</Text>
          <Text color="fg.muted">
            {status.lastSyncedAt ? t('lastSync', { time: when(status.lastSyncedAt) }) : t('never')}
          </Text>
          {status.lastError ? <Text color="orange.fg">{t('readFailed')}</Text> : null}
          {status.pendingCalls > 0 ? (
            <Text color="fg.muted">{t('pending', { count: status.pendingCalls })}</Text>
          ) : null}
          {status.failedCalls > 0 ? (
            <Text color="orange.fg" fontWeight="semibold">
              {t('failed', { count: status.failedCalls })}
            </Text>
          ) : null}
        </Stack>
        <Button
          size="sm"
          variant="outline"
          rounded="full"
          loading={action.pending}
          onClick={() => void action.run(() => sync(), t('synced'))}
        >
          {t('syncNow')}
        </Button>
      </Flex>
      {action.failure ? (
        <Box mt="3">
          <FormAlert>{action.failure}</FormAlert>
        </Box>
      ) : null}
    </Box>
  );
}
