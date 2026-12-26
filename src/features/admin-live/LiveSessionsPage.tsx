'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Button,
  HStack,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { ContentDialog } from '@/components/admin/ContentDialog';
import { useNewDialog } from '@/lib/use-new-param';
import { NewLiveSessionForm } from './NewLiveSessionPage';
import { useState } from 'react';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { PillFilter } from '@/components/admin/PillFilter';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { LiveSessionsDocument, type LiveSessionStatus } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { LiveDot } from './LiveDot';
import { LIVE_PALETTE, LIVE_STATUSES } from './live-rules';

/** TikTok live sessions, newest first (MANAGER). */
export function LiveSessionsPage() {
  const t = useTranslations('live');
  const ts = useTranslations('enums.liveStatus');
  const href = useAdminHref();
  const text = useLocalized();
  const dateTime = useDateTime();
  const [status, setStatus] = useState<LiveSessionStatus | ''>('');
  const [creating, setCreating] = useNewDialog();
  const { data, error, refetch, fetchMore } = useQuery(LiveSessionsDocument, {
    variables: { first: 20, status: status || undefined },
  });
  return (
    <Stack gap="5">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          <Button
            rounded="full"
            px="5"
            bg="#ffc53d"
            color="gray.900"
            _hover={{ bg: '#ffd36b' }}
            onClick={() => setCreating(true)}
          >
            + {t('add')}
          </Button>
        }
      />
      <PillFilter
        label={t('status')}
        value={status}
        onChange={setStatus}
        options={[
          { value: '' as const, label: t('allStatuses') },
          ...LIVE_STATUSES.map((v) => ({ value: v, label: ts(v) })),
        ]}
      />
      <PagedList
        connection={data?.liveSessions}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(sessions) => (
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
            {sessions.map((s) => {
              const live = s.status === 'LIVE';
              return (
                <LinkBox
                  key={s.id}
                  as="article"
                  aria-label={text(s.title)}
                  display="flex"
                  flexDirection="column"
                  gap="4"
                  p="5"
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor={live ? 'transparent' : 'border.muted'}
                  bg={live ? 'gray.900' : 'bg'}
                  bgGradient={live ? 'to-br' : undefined}
                  gradientFrom={live ? 'gray.900' : undefined}
                  gradientTo={live ? '#3a1d1d' : undefined}
                  color={live ? 'white' : undefined}
                  shadow={live ? 'lg' : 'xs'}
                  transition="box-shadow 0.2s, transform 0.2s"
                  _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
                >
                  <HStack justify="space-between" gap="2">
                    <Badge
                      colorPalette={LIVE_PALETTE[s.status]}
                      variant={live ? 'solid' : 'subtle'}
                      rounded="full"
                      px="2.5"
                    >
                      {live ? <LiveDot /> : null}
                      {ts(s.status)}
                    </Badge>
                    <Text fontFamily="mono" fontSize="xs" color={live ? 'gray.300' : 'fg.muted'}>
                      /l/{s.code}
                    </Text>
                  </HStack>
                  <Stack gap="1">
                    <LinkOverlay asChild>
                      <NextLink href={href(`/live/${s.id}`)}>
                        <Text fontSize="lg" fontWeight="bold" lineHeight="1.25">
                          {text(s.title)}
                        </Text>
                      </NextLink>
                    </LinkOverlay>
                    <Text fontSize="xs" color={live ? 'gray.300' : 'fg.muted'}>
                      {dateTime(s.startedAt ?? s.startsAt)}
                      {(s.endedAt ?? s.endsAt) ? ` – ${dateTime(s.endedAt ?? s.endsAt)}` : ''}
                    </Text>
                  </Stack>
                  <HStack gap="1.5" wrap="wrap">
                    {s.products.map((p) => (
                      <Badge
                        key={p.product.id}
                        variant="outline"
                        rounded="full"
                        px="2.5"
                        color={live ? 'gray.100' : undefined}
                        borderColor={live ? 'whiteAlpha.300' : undefined}
                      >
                        {text(p.product.name)}
                      </Badge>
                    ))}
                  </HStack>
                  <SimpleGrid
                    columns={2}
                    gap="3"
                    mt="auto"
                    p="3"
                    rounded="xl"
                    bg={live ? 'whiteAlpha.100' : 'bg.subtle'}
                  >
                    <Stack gap="0">
                      <Text fontSize="xs" color={live ? 'gray.300' : 'fg.muted'}>
                        {t('orders')}
                      </Text>
                      <Text fontSize="lg" fontWeight="black">
                        {formatCount(s.results.orders)}
                      </Text>
                    </Stack>
                    <Stack gap="0" textAlign="end">
                      <Text fontSize="xs" color={live ? 'gray.300' : 'fg.muted'}>
                        {t('revenue')}
                      </Text>
                      <Text fontSize="lg" fontWeight="black" color={live ? '#ffc53d' : undefined}>
                        <Money amount={s.results.revenue} />
                      </Text>
                    </Stack>
                  </SimpleGrid>
                </LinkBox>
              );
            })}
          </SimpleGrid>
        )}
      </PagedList>
      {creating ? (
        <ContentDialog
          open
          onClose={() => setCreating(false)}
          title={t('add')}
          intro={t('newIntro')}
          size="xl"
        >
          <NewLiveSessionForm />
        </ContentDialog>
      ) : null}
    </Stack>
  );
}
