'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  HStack,
  Input,
  Progress,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { notifySuccess } from '@/components/Toaster';
import { CopyValue } from '@/components/admin/CopyValue';
import { FigureTile } from '@/components/admin/FigureTile';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { FormDialog } from '@/components/form/FormDialog';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import {
  LiveSessionDocument,
  SetLiveSessionStatusDocument,
  UpdateLiveSessionDocument,
  type LiveSessionFieldsFragment,
  type LiveSessionStatus,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useApiAction } from '@/lib/form/use-api-form';
import { useLocalized } from '@/lib/localized';
import { LiveDot } from './LiveDot';
import { LiveForm } from './LiveForm';
import { LIVE_NEXT, LIVE_PALETTE, liveLinkUrl } from './live-rules';

/** The page's origin never changes while it is open: nothing to subscribe to. */
const noSubscribe = () => () => {};

export function LiveSessionPage({ id }: { id: string }) {
  const t = useTranslations('live');
  const href = useAdminHref();
  const text = useLocalized();
  const ts = useTranslations('enums.liveStatus');
  // While live, the counts change with every order: refresh them.
  const { data, error, refetch, startPolling, stopPolling } = useQuery(LiveSessionDocument, {
    variables: { id },
  });
  const session = data?.liveSession;
  const live = session?.status === 'LIVE';
  useEffect(() => {
    if (!live) return;
    startPolling(15_000);
    return () => stopPolling();
  }, [live, startPolling, stopPolling]);
  const back = { href: href('/live'), label: t('title') };
  if (!session)
    return (
      <PageLoading title={t('session')} back={back} error={error} onRetry={() => void refetch()} />
    );
  return (
    <Stack gap="6">
      <PageHeader
        title={text(session.title)}
        back={back}
        badge={
          <Badge
            colorPalette={LIVE_PALETTE[session.status]}
            variant={live ? 'solid' : 'subtle'}
            rounded="full"
            px="2.5"
          >
            {live ? <LiveDot /> : null}
            {ts(session.status)}
          </Badge>
        }
      />
      <ControlCard session={session} />
      <ResultsSection session={session} />
      <ProductsSection session={session} />
      <EditSection session={session} />
    </Stack>
  );
}

export function StatusActions({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live.actions');
  const [setStatus] = useMutation(SetLiveSessionStatusDocument);
  const action = useApiAction();
  const [ending, setEnding] = useState(false);
  const move = (status: LiveSessionStatus) =>
    action.run(() => setStatus({ variables: { id: session.id, status } }), t(`done.${status}`));
  const next = LIVE_NEXT[session.status];
  if (next.length === 0) return null;
  return (
    <Stack gap="2">
      <HStack gap="2" wrap="wrap">
        {next.map((status) =>
          status === 'ENDED' ? (
            <Button
              key={status}
              size="sm"
              rounded="full"
              variant="outline"
              colorPalette="red"
              onClick={() => setEnding(true)}
            >
              {t(session.status === 'LIVE' ? 'end' : 'close')}
            </Button>
          ) : (
            <Button
              key={status}
              size="sm"
              rounded="full"
              variant={status === 'LIVE' ? 'solid' : 'outline'}
              colorPalette={status === 'LIVE' ? 'red' : undefined}
              loading={action.pending}
              onClick={() => void move(status)}
            >
              {t(`to.${status}`)}
            </Button>
          ),
        )}
      </HStack>
      {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
      <FormDialog
        open={ending}
        onClose={() => setEnding(false)}
        title={t(session.status === 'LIVE' ? 'endTitle' : 'closeTitle')}
        submitLabel={t(session.status === 'LIVE' ? 'end' : 'close')}
        submitting={action.pending}
        failure={action.failure}
        onSubmit={(e) => {
          e.preventDefault();
          // Closed only when it worked; a refusal stays visible in the dialog.
          void move('ENDED').then((ok) => ok && setEnding(false));
        }}
      >
        <Text>{t('endWarning')}</Text>
      </FormDialog>
    </Stack>
  );
}

/** The live link to share and the start / end buttons, in one dark card at the top. */
function ControlCard({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live');
  // This site's address (the storefront and the dashboard share it); empty on the server.
  const origin = useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => '',
  );
  const url = liveLinkUrl(origin, session.code);
  return (
    <Stack
      gap="4"
      p={{ base: '5', md: '6' }}
      rounded="2xl"
      bgGradient="to-br"
      gradientFrom="gray.900"
      gradientTo={session.status === 'LIVE' ? '#3a1d1d' : 'gray.800'}
      color="white"
      shadow="lg"
    >
      <Stack gap="2">
        <Text fontSize="sm" fontWeight="semibold" color="gray.300">
          {t('link')}
        </Text>
        <CopyValue value={url} copyLabel={t('copy')} copiedLabel={t('copied')} onDark>
          <Input
            readOnly
            value={url}
            aria-label={t('link')}
            fontFamily="mono"
            flex="1"
            rounded="xl"
            bg="whiteAlpha.100"
            borderColor="whiteAlpha.300"
            color="#ffc53d"
            fontWeight="semibold"
          />
        </CopyValue>
        <Text fontSize="xs" color="gray.400">
          {t('linkHint')}
        </Text>
      </Stack>
      {LIVE_NEXT[session.status].length > 0 ? (
        <Box bg="bg" color="fg" p="3" rounded="xl" w="fit-content" maxW="full">
          <StatusActions session={session} />
        </Box>
      ) : null}
    </Stack>
  );
}

function ResultsSection({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live.results');
  const dateTime = useDateTime();
  const r = session.results;
  return (
    <Section title={t('title')}>
      <Stack gap="4">
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap="4">
          <FigureTile tone="accent" label={t('revenue')} value={<Money amount={r.revenue} />} />
          <FigureTile label={t('paid')} value={<Money amount={r.paidRevenue} />} />
          <FigureTile
            tone={r.unpaidRevenue > 0 ? 'warn' : 'plain'}
            label={t('unpaid')}
            value={<Money amount={r.unpaidRevenue} />}
          />
        </SimpleGrid>
        <SimpleGrid columns={{ base: 2, md: 4 }} gap="4">
          <FigureTile label={t('visits')} value={formatCount(r.visits)} />
          <FigureTile label={t('ordersPlaced')} value={formatCount(r.ordersPlaced)} />
          <FigureTile label={t('orders')} value={formatCount(r.orders)} />
          <FigureTile label={t('units')} value={formatCount(r.units)} />
        </SimpleGrid>
        <Text fontSize="sm" color="fg.muted">
          {t('times')}: {session.startedAt ? dateTime(session.startedAt) : '—'} –{' '}
          {session.endedAt ? dateTime(session.endedAt) : '—'}
        </Text>
      </Stack>
    </Section>
  );
}

function ProductsSection({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live.products');
  const ts = useTranslations('enums.productStatus');
  const text = useLocalized();
  return (
    <Section title={t('title')}>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
        {session.products.map((p) => {
          const name = text(p.product.name);
          const limit = p.quantityLimit;
          return (
            <Stack
              key={p.product.id}
              as="article"
              aria-label={name}
              gap="3"
              p="4"
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.muted"
              bg="bg.subtle"
            >
              <HStack justify="space-between" align="start" gap="2">
                <Text fontWeight="bold">{name}</Text>
                {p.product.status !== 'PUBLISHED' ? (
                  <Badge colorPalette="orange" rounded="full">
                    {ts(p.product.status)}
                  </Badge>
                ) : null}
              </HStack>
              <HStack gap="3" align="baseline">
                <Text fontSize="2xl" fontWeight="black" letterSpacing="-0.02em">
                  <Money amount={p.livePrice} />
                </Text>
                <Text fontSize="sm" color="fg.muted" textDecoration="line-through">
                  <Money amount={p.product.price} />
                </Text>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                {t('livePrice')} · {t('normalPrice')}
              </Text>
              <Stack gap="1.5">
                <HStack justify="space-between" fontSize="sm">
                  <Text color="fg.muted">{t('sold')}</Text>
                  <Text fontWeight="semibold">
                    {limit === null
                      ? formatCount(p.sold)
                      : `${formatCount(p.sold)} / ${formatCount(limit)}`}
                  </Text>
                </HStack>
                {limit !== null && limit > 0 ? (
                  <Progress.Root
                    size="sm"
                    value={Math.min(100, (p.sold / limit) * 100)}
                    colorPalette={p.left === 0 ? 'red' : 'yellow'}
                    aria-label={t('sold')}
                  >
                    <Progress.Track rounded="full" bg="bg.muted">
                      <Progress.Range rounded="full" />
                    </Progress.Track>
                  </Progress.Root>
                ) : null}
                <HStack justify="space-between" fontSize="sm">
                  <Text color="fg.muted">{t('left')}</Text>
                  <Text fontWeight="semibold">
                    {p.left === null ? t('noLimit') : formatCount(p.left)}
                  </Text>
                </HStack>
                <HStack justify="space-between" fontSize="sm">
                  <Text color="fg.muted">{t('maxPerBuyer')}</Text>
                  <Text fontWeight="semibold">
                    {p.maxPerBuyer === null ? t('noLimit') : formatCount(p.maxPerBuyer)}
                  </Text>
                </HStack>
              </Stack>
            </Stack>
          );
        })}
      </SimpleGrid>
    </Section>
  );
}

function EditSection({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live');
  const [update] = useMutation(UpdateLiveSessionDocument);
  const ended = session.status === 'ENDED';
  return (
    <Stack gap="3">
      {session.status === 'LIVE' ? <FormAlert status="info">{t('liveEditHint')}</FormAlert> : null}
      {ended ? <FormAlert status="info">{t('endedHint')}</FormAlert> : null}
      {/* Remount after a save from elsewhere (status), so the form shows the current values. */}
      <LiveForm
        key={session.updatedAt}
        session={session}
        disabled={ended}
        submitLabel={t('save')}
        onSave={async (input) => {
          await update({ variables: { id: session.id, input } });
          notifySuccess(t('saved'));
        }}
      />
    </Stack>
  );
}
