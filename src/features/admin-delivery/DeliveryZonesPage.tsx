'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Heading, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/components/FormField';
import { EmptyText } from '@/components/admin/EmptyText';
import { FigureTile } from '@/components/admin/FigureTile';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { PillFilter } from '@/components/admin/PillFilter';
import { QueryState } from '@/components/admin/QueryState';
import { FormDialog } from '@/components/form/FormDialog';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  CreateDeliveryZoneDocument,
  DeliveryZonesDocument,
  UpdateDeliveryZoneDocument,
  type DeliveryZoneFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { useLocalized } from '@/lib/localized';
import { zoneDefaults, zoneSchema } from './zone-form';

const FILTERS = ['all', 'active', 'inactive'] as const;
type Filter = (typeof FILTERS)[number];

/** Delivery zones, in the storefront's order. Zones are never deleted: switch them off. */
export function DeliveryZonesPage() {
  const t = useTranslations('delivery');
  const can = useCan();
  const editable = can('delivery.manage');
  const { data, error, refetch } = useQuery(DeliveryZonesDocument);
  const [editing, setEditing] = useState<DeliveryZoneFieldsFragment | 'new' | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const localized = useLocalized();
  const zones = data?.deliveryZones;
  const shown = zones?.filter((z) =>
    filter === 'all' ? true : filter === 'active' ? z.active : !z.active,
  );
  const active = zones?.filter((z) => z.active) ?? [];
  // The quickest promise among the zones buyers can choose (the API's own day ranges).
  const fastest = [...active].sort(
    (x, y) =>
      x.estimatedDays.min - y.estimatedDays.min || x.estimatedDays.max - y.estimatedDays.max,
  )[0];
  return (
    <Stack gap="5">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          editable ? (
            <Button
              size="sm"
              rounded="full"
              bg="#ffc53d"
              color="gray.900"
              _hover={{ bg: '#f5b71f' }}
              onClick={() => setEditing('new')}
            >
              + {t('add')}
            </Button>
          ) : null
        }
      />
      {!zones ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : zones.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <>
          <SimpleGrid columns={{ base: 1, sm: 3 }} gap="4">
            <FigureTile
              tone="accent"
              label={t('activeZones')}
              value={t('ofTotal', { n: active.length, total: zones.length })}
              icon={<TruckIcon />}
            />
            <FigureTile
              label={t('podZones')}
              value={formatCount(active.filter((z) => z.payOnDeliveryAvailable).length)}
              help={t('podZonesHelp')}
            />
            <FigureTile
              label={t('fastest')}
              value={
                fastest
                  ? t('daysValue', {
                      min: fastest.estimatedDays.min,
                      max: fastest.estimatedDays.max,
                    })
                  : '—'
              }
              help={fastest ? localized(fastest.name) : undefined}
            />
          </SimpleGrid>
          <PillFilter
            label={t('status')}
            value={filter}
            onChange={setFilter}
            options={FILTERS.map((f) => ({ value: f, label: t(`filter.${f}`) }))}
          />
          {shown && shown.length > 0 ? (
            <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
              {shown.map((zone) => (
                <ZoneCard
                  key={zone.id}
                  zone={zone}
                  onEdit={editable ? () => setEditing(zone) : undefined}
                />
              ))}
            </SimpleGrid>
          ) : (
            <EmptyText>{t('noneHere')}</EmptyText>
          )}
        </>
      )}
      {editing ? (
        <ZoneDialog
          zone={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Stack>
  );
}

function TruckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 6h11v10H3z" />
      <path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  );
}

function ZoneCard({ zone, onEdit }: { zone: DeliveryZoneFieldsFragment; onEdit?: () => void }) {
  const t = useTranslations('delivery');
  const text = useLocalized();
  const name = text(zone.name);
  const pod = zone.payOnDelivery
    ? zone.payOnDeliveryAvailable
      ? { palette: 'green', label: t('podOn') }
      : { palette: 'orange', label: t('podShopOff') }
    : { palette: 'gray', label: t('podOff') };
  return (
    <Stack
      as="article"
      aria-label={name}
      gap="4"
      p="5"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      bg="bg"
      shadow="xs"
      opacity={zone.active ? 1 : 0.7}
      transition="box-shadow 0.2s, transform 0.2s"
      _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
    >
      <HStack justify="space-between" align="start" gap="3">
        <HStack gap="3" align="start" minW="0">
          <Box
            display="grid"
            placeItems="center"
            boxSize="10"
            flexShrink={0}
            rounded="xl"
            bg={zone.active ? 'gray.900' : 'bg.muted'}
            color={zone.active ? '#ffc53d' : 'fg.muted'}
          >
            <TruckIcon />
          </Box>
          <Stack gap="0.5" minW="0">
            <Heading as="h3" fontSize="md" fontWeight="bold" truncate>
              {name}
            </Heading>
            <Text fontSize="xs" color="fg.subtle">
              #{zone.sortOrder}
            </Text>
          </Stack>
        </HStack>
        <Badge
          colorPalette={zone.active ? 'green' : 'gray'}
          variant={zone.active ? 'solid' : 'surface'}
          rounded="full"
          px="2.5"
          flexShrink={0}
        >
          {t(zone.active ? 'active' : 'inactive')}
        </Badge>
      </HStack>
      {zone.description ? (
        <Text fontSize="sm" color="fg.muted" lineClamp={2}>
          {text(zone.description)}
        </Text>
      ) : null}
      <HStack
        justify="space-between"
        align="end"
        gap="3"
        p="3"
        rounded="xl"
        bg="bg.subtle"
        mt="auto"
      >
        <Stack gap="0">
          <Text fontSize="xs" color="fg.muted">
            {t('fee')}
          </Text>
          <Text fontSize="xl" fontWeight="black" letterSpacing="-0.02em">
            <Money amount={zone.fee} />
          </Text>
        </Stack>
        <Stack gap="0" textAlign="end">
          <Text fontSize="xs" color="fg.muted">
            {t('days')}
          </Text>
          <Text fontWeight="bold">
            {t('daysValue', { min: zone.estimatedDays.min, max: zone.estimatedDays.max })}
          </Text>
        </Stack>
      </HStack>
      <HStack justify="space-between" gap="3">
        <Badge colorPalette={pod.palette} variant="subtle" rounded="full" px="2.5">
          {pod.label}
        </Badge>
        {onEdit ? (
          <Button size="sm" variant="outline" rounded="full" onClick={onEdit}>
            {t('edit')}
          </Button>
        ) : null}
      </HStack>
    </Stack>
  );
}

function ZoneDialog({ zone, onClose }: { zone?: DeliveryZoneFieldsFragment; onClose: () => void }) {
  const t = useTranslations('delivery');
  const texts = useFormTexts();
  const schema = useMemo(() => zoneSchema(texts), [texts]);
  const [create] = useMutation(CreateDeliveryZoneDocument, {
    refetchQueries: [DeliveryZonesDocument],
  });
  const [update] = useMutation(UpdateDeliveryZoneDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: zoneDefaults(zone),
  });
  const { failure, onSubmit } = useApiForm(form, { success: t(zone ? 'saved' : 'created') });
  const submit = onSubmit(async (input) => {
    if (zone) await update({ variables: { id: zone.id, input } });
    else await create({ variables: { input } });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={zone ? t('editTitle') : t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="lg"
    >
      <LocalizedFields
        name="name"
        label={t('name')}
        register={form.register}
        errors={errors}
        required
      />
      <LocalizedFields
        name="description"
        label={t('description')}
        register={form.register}
        errors={errors}
        multiline
      />
      <SimpleGrid columns={{ base: 1, md: 4 }} gap="4">
        <FormField
          {...form.register('fee')}
          label={t('feeLabel')}
          inputMode="numeric"
          error={errors.fee?.message}
          required
        />
        <FormField
          {...form.register('estimatedDays.min')}
          label={t('minDays')}
          inputMode="numeric"
          error={errors.estimatedDays?.min?.message}
          required
        />
        <FormField
          {...form.register('estimatedDays.max')}
          label={t('maxDays')}
          inputMode="numeric"
          error={errors.estimatedDays?.max?.message}
          required
        />
        <FormField
          {...form.register('sortOrder')}
          label={t('sortOrder')}
          inputMode="numeric"
          error={errors.sortOrder?.message}
        />
      </SimpleGrid>
      <Stack gap="3" p="4" rounded="xl" borderWidth="1px" borderColor="border.muted" bg="bg.subtle">
        <FormSwitch control={form.control} name="active" label={t('activeLabel')} />
        <FormSwitch control={form.control} name="payOnDelivery" label={t('payOnDeliveryLabel')} />
      </Stack>
    </FormDialog>
  );
}
