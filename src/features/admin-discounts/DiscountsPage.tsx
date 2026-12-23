'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, HStack, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect, FormSwitch, SelectField } from '@/components/form/fields';
import { FormDialog } from '@/components/form/FormDialog';
import {
  CreateDiscountCodeDocument,
  DiscountCodesDocument,
  UpdateDiscountCodeDocument,
  type DiscountFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useApiAction, useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import {
  DISCOUNT_TYPES,
  discountDefaults,
  editDiscountSchema,
  newDiscountSchema,
  type DiscountValues,
} from './discount-form';

/** Discount codes, newest first (MANAGER). Codes are never deleted: switch them off. */
export function DiscountsPage() {
  const t = useTranslations('discounts');
  const [active, setActive] = useState('');
  const [editing, setEditing] = useState<DiscountFieldsFragment | 'new' | null>(null);
  const { data, error, refetch, fetchMore } = useQuery(DiscountCodesDocument, {
    variables: { first: 20, active: active === '' ? undefined : active === 'yes' },
  });
  return (
    <Stack gap="4">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          <Button size="sm" onClick={() => setEditing('new')}>
            {t('add')}
          </Button>
        }
      />
      <FilterSelect
        label={t('status')}
        allLabel={t('allStatuses')}
        value={active}
        onChange={setActive}
        options={[
          { value: 'yes', label: t('on') },
          { value: 'no', label: t('off') },
        ]}
      />
      <PagedList
        connection={data?.discountCodes}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(codes) => (
          <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{t('code')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('discount')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('dates')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('minOrder')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('uses')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                  <Table.ColumnHeader />
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {codes.map((d) => (
                  <DiscountRow key={d.id} discount={d} onEdit={() => setEditing(d)} />
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </PagedList>
      {editing ? (
        <DiscountDialog
          discount={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Stack>
  );
}

/** "10 %" or "TSh 5,000": the code's value as the API stores it. */
function DiscountValue({ discount }: { discount: Pick<DiscountFieldsFragment, 'type' | 'value'> }) {
  return discount.type === 'PERCENT' ? <>{discount.value} %</> : <Money amount={discount.value} />;
}

function DiscountRow({
  discount: d,
  onEdit,
}: {
  discount: DiscountFieldsFragment;
  onEdit: () => void;
}) {
  const t = useTranslations('discounts');
  const dateTime = useDateTime();
  const [update] = useMutation(UpdateDiscountCodeDocument);
  const action = useApiAction();
  return (
    <Table.Row verticalAlign="top">
      <Table.Cell>
        <Text fontFamily="mono" fontWeight="medium">
          {d.code}
        </Text>
        {d.description ? (
          <Text fontSize="xs" color="fg.muted">
            {d.description}
          </Text>
        ) : null}
      </Table.Cell>
      <Table.Cell>
        <DiscountValue discount={d} />
      </Table.Cell>
      <Table.Cell fontSize="xs">
        {d.startsAt || d.endsAt ? (
          <>
            {d.startsAt ? dateTime(d.startsAt) : t('anyTime')} –{' '}
            {d.endsAt ? dateTime(d.endsAt) : t('anyTime')}
          </>
        ) : (
          t('anyTime')
        )}
      </Table.Cell>
      <Table.Cell textAlign="end">
        {d.minOrderAmount ? <Money amount={d.minOrderAmount} /> : t('noMinimum')}
      </Table.Cell>
      <Table.Cell textAlign="end">
        {formatCount(d.uses)}
        {d.maxUses === null ? '' : ` / ${formatCount(d.maxUses)}`}
        {d.maxUsesPerPhone === null ? null : (
          <Text fontSize="xs" color="fg.muted">
            {t('perPhone', { count: d.maxUsesPerPhone })}
          </Text>
        )}
      </Table.Cell>
      <Table.Cell>
        <Badge colorPalette={d.active ? 'green' : 'gray'}>{t(d.active ? 'on' : 'off')}</Badge>
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Stack gap="1" align="end">
          <HStack gap="2">
            <Button size="xs" variant="outline" onClick={onEdit}>
              {t('edit')}
            </Button>
            <Button
              size="xs"
              variant="outline"
              colorPalette={d.active ? 'red' : undefined}
              loading={action.pending}
              onClick={() =>
                void action.run(
                  () => update({ variables: { id: d.id, input: { active: !d.active } } }),
                  t(d.active ? 'switchedOff' : 'switchedOn', { code: d.code }),
                )
              }
            >
              {t(d.active ? 'switchOff' : 'switchOn')}
            </Button>
          </HStack>
          {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
        </Stack>
      </Table.Cell>
    </Table.Row>
  );
}

export function DiscountDialog({
  discount,
  onClose,
}: {
  discount?: DiscountFieldsFragment;
  onClose: () => void;
}) {
  const t = useTranslations('discounts');
  const tt = useTranslations('enums.discountType');
  const texts = useFormTexts();
  // One form for both: a new code also has the code field; the code itself never changes.
  const schema = useMemo(
    () =>
      (discount ? editDiscountSchema(texts) : newDiscountSchema(texts)) as ReturnType<
        typeof newDiscountSchema
      >,
    [discount, texts],
  );
  const [create] = useMutation(CreateDiscountCodeDocument, {
    refetchQueries: [DiscountCodesDocument],
  });
  const [update] = useMutation(UpdateDiscountCodeDocument);
  const form = useForm<DiscountValues, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: discountDefaults(discount),
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { DISCOUNT_CODE_TAKEN: 'code' },
    success: t(discount ? 'saved' : 'created'),
  });
  const submit = onSubmit(async ({ code, ...input }) => {
    if (discount) await update({ variables: { id: discount.id, input } });
    else await create({ variables: { input: { code, ...input } } });
    onClose();
  });
  const type = useWatch({ control: form.control, name: 'type' });
  const { errors, isSubmitting } = form.formState;
  const { register } = form;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={discount ? t('editTitle', { code: discount.code }) : t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="lg"
    >
      {discount ? null : (
        <FormField
          {...register('code')}
          label={t('code')}
          hint={t('codeHint')}
          autoComplete="off"
          textTransform="uppercase"
          error={errors.code?.message}
          required
        />
      )}
      <FormField
        {...register('description')}
        label={t('description')}
        hint={t('descriptionHint')}
        error={errors.description?.message}
      />
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
        <SelectField
          {...register('type')}
          label={t('type')}
          placeholder={t('chooseType')}
          options={DISCOUNT_TYPES.map((value) => ({ value, label: tt(value) }))}
          error={errors.type?.message}
          required
        />
        <FormField
          {...register('value')}
          label={type === 'FIXED' ? t('valueFixed') : t('valuePercent')}
          inputMode="numeric"
          error={errors.value?.message}
          required
        />
        <FormField
          {...register('startsAt')}
          type="datetime-local"
          label={t('startsAt')}
          hint={t('timeHint')}
          error={errors.startsAt?.message}
        />
        <FormField
          {...register('endsAt')}
          type="datetime-local"
          label={t('endsAt')}
          error={errors.endsAt?.message}
        />
        <FormField
          {...register('minOrderAmount')}
          label={t('minOrderLabel')}
          hint={t('minOrderHint')}
          inputMode="numeric"
          error={errors.minOrderAmount?.message}
        />
        <FormField
          {...register('maxUses')}
          label={t('maxUses')}
          hint={t('noLimitHint')}
          inputMode="numeric"
          error={errors.maxUses?.message}
        />
        <FormField
          {...register('maxUsesPerPhone')}
          label={t('maxUsesPerPhone')}
          hint={t('noLimitHint')}
          inputMode="numeric"
          error={errors.maxUsesPerPhone?.message}
        />
      </SimpleGrid>
      <FormSwitch control={form.control} name="active" label={t('activeLabel')} />
      {discount ? (
        <Text fontSize="xs" color="fg.muted">
          {t('editHint')}
        </Text>
      ) : null}
    </FormDialog>
  );
}
