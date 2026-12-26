'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Box, Button, HStack, Progress, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { PillFilter } from '@/components/admin/PillFilter';
import { FormSwitch, SelectField } from '@/components/form/fields';
import { notifySuccess } from '@/components/Toaster';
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

const FILTERS = ['', 'yes', 'no'] as const;

/** Discount codes, newest first (MANAGER). Codes are never deleted: switch them off. */
export function DiscountsPage() {
  const t = useTranslations('discounts');
  const [active, setActive] = useState<(typeof FILTERS)[number]>('');
  const [editing, setEditing] = useState<DiscountFieldsFragment | 'new' | null>(null);
  const { data, error, refetch, fetchMore } = useQuery(DiscountCodesDocument, {
    variables: { first: 20, active: active === '' ? undefined : active === 'yes' },
  });
  return (
    <Stack gap="5">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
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
        }
      />
      <PillFilter
        label={t('status')}
        value={active}
        onChange={setActive}
        options={FILTERS.map((f) => ({
          value: f,
          label: t(f === '' ? 'allStatuses' : f === 'yes' ? 'on' : 'off'),
        }))}
      />
      <PagedList
        connection={data?.discountCodes}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(codes) => (
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
            {codes.map((d) => (
              <DiscountCard key={d.id} discount={d} onEdit={() => setEditing(d)} />
            ))}
          </SimpleGrid>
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

type CodeState = 'live' | 'scheduled' | 'expired' | 'usedUp' | 'off';

const STATE_PALETTE: Record<CodeState, string> = {
  live: 'green',
  scheduled: 'blue',
  expired: 'orange',
  usedUp: 'purple',
  off: 'gray',
};

/** What a buyer would meet right now, from the switch, the dates and the uses the API gives. */
function codeState(d: DiscountFieldsFragment, now: number): CodeState {
  if (!d.active) return 'off';
  if (d.startsAt && Date.parse(d.startsAt) > now) return 'scheduled';
  if (d.endsAt && Date.parse(d.endsAt) <= now) return 'expired';
  if (d.maxUses !== null && d.uses >= d.maxUses) return 'usedUp';
  return 'live';
}

function DiscountCard({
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
  const [now] = useState(() => Date.now());
  const state = codeState(d, now);
  const dim = state !== 'live';
  const copy = () => {
    void navigator.clipboard
      ?.writeText(d.code)
      .then(() => notifySuccess(t('copied', { code: d.code })));
  };
  return (
    <Stack
      as="article"
      aria-label={d.code}
      gap="0"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      bg="bg"
      shadow="xs"
      overflow="hidden"
      transition="box-shadow 0.2s, transform 0.2s"
      _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
    >
      <Box
        position="relative"
        px="5"
        pt="5"
        pb="6"
        bg={dim ? 'gray.700' : 'gray.900'}
        color="white"
      >
        <HStack justify="space-between" align="start" gap="3">
          <Stack gap="0">
            <Text
              fontSize="3xl"
              fontWeight="black"
              letterSpacing="-0.03em"
              lineHeight="1"
              color={dim ? 'gray.200' : '#ffc53d'}
            >
              <DiscountValue discount={d} />
            </Text>
            <Text fontSize="xs" color="gray.300" mt="1">
              {t('offItems')}
            </Text>
          </Stack>
          <Badge
            colorPalette={STATE_PALETTE[state]}
            variant={state === 'off' ? 'surface' : 'solid'}
            rounded="full"
            px="2.5"
          >
            {t(`state.${state}`)}
          </Badge>
        </HStack>
        {/* Ticket notches and the tear line. */}
        <Box
          aria-hidden="true"
          position="absolute"
          insetX="4"
          bottom="0"
          borderBottomWidth="2px"
          borderStyle="dashed"
          borderColor="whiteAlpha.300"
        />
        {(['-10px', 'auto'] as const).map((l, i) => (
          <Box
            key={i}
            aria-hidden="true"
            position="absolute"
            bottom="-10px"
            left={i === 0 ? '-10px' : undefined}
            right={i === 1 ? '-10px' : undefined}
            boxSize="20px"
            rounded="full"
            bg="bg.subtle"
            borderWidth="1px"
            borderColor="border.muted"
          />
        ))}
      </Box>
      <Stack gap="3" p="5" pt="4" flex="1">
        <HStack justify="space-between" gap="2">
          <Text fontFamily="mono" fontWeight="bold" fontSize="lg" letterSpacing="0.06em" truncate>
            {d.code}
          </Text>
          <Button size="xs" variant="ghost" rounded="full" onClick={copy}>
            {t('copy')}
          </Button>
        </HStack>
        {d.description ? (
          <Text fontSize="sm" color="fg.muted" lineClamp={2}>
            {d.description}
          </Text>
        ) : null}
        <Stack gap="1.5" fontSize="sm">
          <Fact label={t('dates')}>
            {d.startsAt || d.endsAt ? (
              <>
                {d.startsAt ? dateTime(d.startsAt) : t('anyTime')} –{' '}
                {d.endsAt ? dateTime(d.endsAt) : t('anyTime')}
              </>
            ) : (
              t('anyTime')
            )}
          </Fact>
          <Fact label={t('minOrder')}>
            {d.minOrderAmount ? <Money amount={d.minOrderAmount} /> : t('noMinimum')}
          </Fact>
          {d.maxUsesPerPhone === null ? null : (
            <Fact label={t('maxUsesPerPhone')}>{formatCount(d.maxUsesPerPhone)}</Fact>
          )}
        </Stack>
        <Stack gap="1.5" mt="auto">
          <HStack justify="space-between" fontSize="sm">
            <Text color="fg.muted">{t('uses')}</Text>
            <Text fontWeight="semibold">
              {d.maxUses === null
                ? t('usesNoLimit', { uses: formatCount(d.uses) })
                : t('usesOf', { uses: formatCount(d.uses), max: formatCount(d.maxUses) })}
            </Text>
          </HStack>
          {d.maxUses === null ? null : (
            <Progress.Root
              size="sm"
              value={Math.min(100, d.maxUses > 0 ? (d.uses / d.maxUses) * 100 : 100)}
              colorPalette={state === 'usedUp' ? 'purple' : 'yellow'}
              aria-label={t('uses')}
            >
              <Progress.Track rounded="full" bg="bg.muted">
                <Progress.Range rounded="full" />
              </Progress.Track>
            </Progress.Root>
          )}
        </Stack>
      </Stack>
      <Stack gap="2" px="5" pb="5">
        <HStack gap="2">
          <Button size="sm" variant="outline" rounded="full" flex="1" onClick={onEdit}>
            {t('edit')}
          </Button>
          <Button
            size="sm"
            rounded="full"
            flex="1"
            variant={d.active ? 'outline' : 'solid'}
            colorPalette={d.active ? 'red' : undefined}
            bg={d.active ? undefined : 'gray.900'}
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
    </Stack>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <HStack justify="space-between" gap="3" align="start">
      <Text color="fg.muted" flexShrink={0}>
        {label}
      </Text>
      <Text textAlign="end" fontWeight="medium">
        {children}
      </Text>
    </HStack>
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
