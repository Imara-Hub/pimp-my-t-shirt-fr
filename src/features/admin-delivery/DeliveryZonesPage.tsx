'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, HStack, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/components/FormField';
import { EmptyText } from '@/components/admin/EmptyText';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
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
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { useLocalized } from '@/lib/localized';
import { zoneDefaults, zoneSchema } from './zone-form';

/** Delivery zones, in the storefront's order. Zones are never deleted: switch them off. */
export function DeliveryZonesPage() {
  const t = useTranslations('delivery');
  const can = useCan();
  const text = useLocalized();
  const editable = can('delivery.manage');
  const { data, error, refetch } = useQuery(DeliveryZonesDocument);
  const [editing, setEditing] = useState<DeliveryZoneFieldsFragment | 'new' | null>(null);
  const zones = data?.deliveryZones;
  return (
    <Stack gap="4">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          editable ? (
            <Button size="sm" onClick={() => setEditing('new')}>
              {t('add')}
            </Button>
          ) : null
        }
      />
      {!zones ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : zones.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('name')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('fee')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('days')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('payOnDelivery')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                {editable ? <Table.ColumnHeader /> : null}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {zones.map((zone) => (
                <Table.Row key={zone.id}>
                  <Table.Cell>
                    <Text fontWeight="medium">{text(zone.name)}</Text>
                    {zone.description ? (
                      <Text fontSize="xs" color="fg.muted">
                        {text(zone.description)}
                      </Text>
                    ) : null}
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    <Money amount={zone.fee} />
                  </Table.Cell>
                  <Table.Cell>
                    {t('daysValue', { min: zone.estimatedDays.min, max: zone.estimatedDays.max })}
                  </Table.Cell>
                  <Table.Cell>
                    {/* The zone switch, and whether buyers can choose it now (the shop switch too). */}
                    <HStack gap="2">
                      <Badge colorPalette={zone.payOnDelivery ? 'green' : 'gray'}>
                        {t(zone.payOnDelivery ? 'on' : 'off')}
                      </Badge>
                      {zone.payOnDelivery && !zone.payOnDeliveryAvailable ? (
                        <Text fontSize="xs" color="fg.muted">
                          {t('shopSwitchOff')}
                        </Text>
                      ) : null}
                    </HStack>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge colorPalette={zone.active ? 'green' : 'gray'}>
                      {t(zone.active ? 'active' : 'inactive')}
                    </Badge>
                  </Table.Cell>
                  {editable ? (
                    <Table.Cell textAlign="end">
                      <Button size="xs" variant="outline" onClick={() => setEditing(zone)}>
                        {t('edit')}
                      </Button>
                    </Table.Cell>
                  ) : null}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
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
      <Stack gap="3">
        <FormSwitch control={form.control} name="active" label={t('activeLabel')} />
        <FormSwitch control={form.control} name="payOnDelivery" label={t('payOnDeliveryLabel')} />
      </Stack>
    </FormDialog>
  );
}
