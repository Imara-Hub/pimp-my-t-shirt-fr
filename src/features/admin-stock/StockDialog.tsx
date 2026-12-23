'use client';

import { useMutation } from '@apollo/client/react';
import { DataList, SegmentGroup, Stack } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { SelectField, TextareaField } from '@/components/form/fields';
import {
  AdjustStockDocument,
  ReceiveStockDocument,
  WriteOffStockDocument,
  type StockAdjustReason,
  type StockReceiveReason,
  type StockWriteOffReason,
} from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { STOCK_REASONS, stockChangeSchema, type StockChange } from './stock-forms';

export interface StockTarget {
  id: string;
  sku: string;
  onHand: number;
  reserved: number;
  available: number;
}

/** Receive, count (adjust) or write off one variant's stock, with a reason. */
export function StockDialog({
  variant,
  open,
  onClose,
}: {
  variant: StockTarget;
  open: boolean;
  onClose: () => void;
}) {
  const [change, setChange] = useState<StockChange>('receive');
  return (
    <StockChangeForm
      key={change}
      variant={variant}
      change={change}
      setChange={setChange}
      open={open}
      onClose={onClose}
    />
  );
}

function StockChangeForm({
  variant,
  change,
  setChange,
  open,
  onClose,
}: {
  variant: StockTarget;
  change: StockChange;
  setChange: (c: StockChange) => void;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('stock');
  const tr = useTranslations('enums.stockReason');
  const texts = useFormTexts();
  const schema = useMemo(() => stockChangeSchema(texts, change, variant), [texts, change, variant]);
  const [receive] = useMutation(ReceiveStockDocument);
  const [adjust] = useMutation(AdjustStockDocument);
  const [writeOff] = useMutation(WriteOffStockDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      quantity: change === 'adjust' ? String(variant.onHand) : '',
      reason: '',
      note: '',
    },
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { STOCK_BELOW_RESERVED: 'quantity', OUT_OF_STOCK: 'quantity' },
    success: t(`${change}Done`),
  });
  const submit = onSubmit(async ({ quantity, reason, note }) => {
    const base = { variantId: variant.id, note: note || undefined };
    if (change === 'receive') {
      await receive({
        variables: { input: { ...base, quantity, reason: reason as StockReceiveReason } },
      });
    } else if (change === 'adjust') {
      await adjust({
        variables: {
          input: { ...base, countedOnHand: quantity, reason: reason as StockAdjustReason },
        },
      });
    } else {
      await writeOff({
        variables: { input: { ...base, quantity, reason: reason as StockWriteOffReason } },
      });
    }
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('dialogTitle', { sku: variant.sku })}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={t(`${change}Submit`)}
    >
      <SegmentGroup.Root
        size="sm"
        value={change}
        onValueChange={(e) => e.value && setChange(e.value as StockChange)}
        aria-label={t('changeType')}
      >
        <SegmentGroup.Indicator />
        <SegmentGroup.Items
          items={(['receive', 'adjust', 'writeOff'] as const).map((c) => ({
            value: c,
            label: t(c),
          }))}
        />
      </SegmentGroup.Root>
      <DataList.Root orientation="horizontal" size="sm">
        {(['onHand', 'reserved', 'available'] as const).map((k) => (
          <DataList.Item key={k}>
            <DataList.ItemLabel>{t(k)}</DataList.ItemLabel>
            <DataList.ItemValue>{formatCount(variant[k])}</DataList.ItemValue>
          </DataList.Item>
        ))}
      </DataList.Root>
      <Stack gap="4">
        <FormField
          {...form.register('quantity')}
          label={t(`${change}Quantity`)}
          hint={change === 'adjust' ? t('adjustHint', { reserved: variant.reserved }) : undefined}
          inputMode="numeric"
          error={errors.quantity?.message}
          required
        />
        <SelectField
          {...form.register('reason')}
          label={t('reason')}
          placeholder={t('chooseReason')}
          options={STOCK_REASONS[change].map((r) => ({ value: r, label: tr(r) }))}
          error={errors.reason?.message}
          required
        />
        <TextareaField
          {...form.register('note')}
          label={t('note')}
          hint={t('noteHint')}
          error={errors.note?.message}
        />
      </Stack>
    </FormDialog>
  );
}
