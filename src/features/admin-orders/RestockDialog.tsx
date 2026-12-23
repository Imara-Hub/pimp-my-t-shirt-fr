'use client';

import { useMutation } from '@apollo/client/react';
import { Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import {
  RestockReturnedOrderDocument,
  type OrderFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { zWhole } from '@/lib/form/zod';
import { useLocalized } from '@/lib/localized';
import { sizeLabel } from '@/lib/sizes';
import { restockLeft } from './order-rules';

/** Returned shirts checked and sellable: how many of each go back on the shelf. */
export function RestockDialog({
  order,
  open,
  onClose,
}: {
  order: OrderFieldsFragment;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('orders.restock');
  const texts = useFormTexts();
  const text = useLocalized();
  const withCost = useWithCost();
  const left = useMemo(() => restockLeft(order), [order]);
  // One field per variant (an order may hold the same shirt on two lines).
  const lines = [
    ...new Map(
      order.lines.filter((l) => left.has(l.variantId)).map((l) => [l.variantId, l]),
    ).values(),
  ];
  const schema = useMemo(
    () =>
      z
        .object({
          quantities: z.record(z.string(), z.string()),
        })
        .transform((v, ctx) => {
          const out: { variantId: string; quantity: number }[] = [];
          for (const [variantId, raw] of Object.entries(v.quantities)) {
            const parsed = zWhole(texts, { min: 0, max: left.get(variantId) ?? 0 }).safeParse(raw);
            if (!parsed.success) {
              ctx.addIssue({
                code: 'custom',
                path: ['quantities', variantId],
                message: parsed.error.issues[0]?.message ?? texts.wholeNumber,
              });
            } else if (parsed.data > 0) {
              out.push({ variantId, quantity: parsed.data });
            }
          }
          if (out.length === 0 && Object.keys(v.quantities).length > 0) {
            ctx.addIssue({ code: 'custom', path: ['quantities'], message: t('nothing') });
          }
          return out;
        }),
    [texts, left, t],
  );
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      quantities: Object.fromEntries([...left].map(([id, n]) => [id, String(n)])),
    },
  });
  const [restock] = useMutation(RestockReturnedOrderDocument);
  const { failure, onSubmit } = useApiForm(form, { success: t('done') });
  const submit = onSubmit(async (restockLines) => {
    await restock({ variables: { id: order.id, input: { lines: restockLines }, withCost } });
    onClose();
  });
  const errors = form.formState.errors.quantities;
  // "Enter at least one shirt" belongs to the whole list, not one field.
  const listError = typeof errors?.message === 'string' ? errors.message : null;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('title', { number: order.number })}
      onSubmit={submit}
      submitting={form.formState.isSubmitting}
      failure={failure ?? listError}
      submitLabel={t('submit')}
    >
      <Text fontSize="sm">{t('intro')}</Text>
      <Stack gap="4">
        {lines.map((line) => (
          <FormField
            key={line.variantId}
            {...form.register(`quantities.${line.variantId}`)}
            label={`${text(line.productName)} · ${text(line.colourName)} · ${sizeLabel(line.size)}`}
            hint={t('left', { count: left.get(line.variantId) ?? 0 })}
            inputMode="numeric"
            error={errors?.[line.variantId]?.message}
          />
        ))}
      </Stack>
    </FormDialog>
  );
}
