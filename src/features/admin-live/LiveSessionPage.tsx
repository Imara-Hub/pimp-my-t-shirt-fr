'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Button,
  DataList,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { notifySuccess } from '@/components/Toaster';
import { CopyValue } from '@/components/admin/CopyValue';
import { InfoRow } from '@/components/admin/InfoRow';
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
        badge={<Badge colorPalette={LIVE_PALETTE[session.status]}>{ts(session.status)}</Badge>}
      />
      <StatusActions session={session} />
      <LinkSection session={session} />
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

function LinkSection({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live');
  // This site's address (the storefront and the dashboard share it); empty on the server.
  const origin = useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => '',
  );
  const url = liveLinkUrl(origin, session.code);
  return (
    <Section title={t('link')}>
      <Stack gap="2">
        <CopyValue value={url} copyLabel={t('copy')} copiedLabel={t('copied')}>
          <Input readOnly value={url} aria-label={t('link')} fontFamily="mono" flex="1" />
        </CopyValue>
        <Text fontSize="xs" color="fg.muted">
          {t('linkHint')}
        </Text>
      </Stack>
    </Section>
  );
}

function ResultsSection({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live.results');
  const dateTime = useDateTime();
  const r = session.results;
  return (
    <Section title={t('title')}>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
        <DataList.Root orientation="horizontal" size="sm">
          <InfoRow label={t('visits')}>{formatCount(r.visits)}</InfoRow>
          <InfoRow label={t('ordersPlaced')}>{formatCount(r.ordersPlaced)}</InfoRow>
          <InfoRow label={t('orders')}>{formatCount(r.orders)}</InfoRow>
          <InfoRow label={t('units')}>{formatCount(r.units)}</InfoRow>
        </DataList.Root>
        <DataList.Root orientation="horizontal" size="sm">
          <InfoRow label={t('revenue')}>
            <Money amount={r.revenue} />
          </InfoRow>
          <InfoRow label={t('paid')}>
            <Money amount={r.paidRevenue} />
          </InfoRow>
          <InfoRow label={t('unpaid')}>
            <Money amount={r.unpaidRevenue} />
          </InfoRow>
          <InfoRow label={t('times')}>
            {session.startedAt ? dateTime(session.startedAt) : '—'} –{' '}
            {session.endedAt ? dateTime(session.endedAt) : '—'}
          </InfoRow>
        </DataList.Root>
      </SimpleGrid>
    </Section>
  );
}

function ProductsSection({ session }: { session: LiveSessionFieldsFragment }) {
  const t = useTranslations('live.products');
  const ts = useTranslations('enums.productStatus');
  const text = useLocalized();
  return (
    <Section title={t('title')}>
      <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>{t('product')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('normalPrice')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('livePrice')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('sold')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('left')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('maxPerBuyer')}</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {session.products.map((p) => (
              <Table.Row key={p.product.id}>
                <Table.Cell>
                  <Text fontWeight="medium">{text(p.product.name)}</Text>
                  {p.product.status !== 'PUBLISHED' ? (
                    <Badge colorPalette="orange" size="sm">
                      {ts(p.product.status)}
                    </Badge>
                  ) : null}
                </Table.Cell>
                <Table.Cell textAlign="end">
                  <Money amount={p.product.price} />
                </Table.Cell>
                <Table.Cell textAlign="end" fontWeight="medium">
                  <Money amount={p.livePrice} />
                </Table.Cell>
                <Table.Cell textAlign="end">{formatCount(p.sold)}</Table.Cell>
                <Table.Cell textAlign="end">
                  {p.left === null
                    ? t('noLimit')
                    : `${formatCount(p.left)} / ${formatCount(p.quantityLimit ?? 0)}`}
                </Table.Cell>
                <Table.Cell textAlign="end">
                  {p.maxPerBuyer === null ? t('noLimit') : formatCount(p.maxPerBuyer)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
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
