'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { UpdateVariantDocument, type VariantFieldsFragment } from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { formatTzs } from '@/lib/money';
import { sizeLabel } from '@/lib/sizes';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import { LockedValue } from '@/components/admin/LockedValue';
import { Money } from '@/components/admin/Money';
import { stockFromPos } from '@/features/admin-pos/pos-rules';
import { variantDefaults, variantSchema } from './variant-forms';

/** One size's SKU, its own prices (empty: the product's) and its low-stock threshold. */
export function VariantDialog({
  variant,
  productPrice,
  open,
  onClose,
}: {
  variant: VariantFieldsFragment;
  productPrice: number;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('catalogue.variants');
  const tp = useTranslations('pos');
  const texts = useFormTexts();
  const schema = useMemo(() => variantSchema(texts), [texts]);
  const withCost = useWithCost();
  const [update] = useMutation(UpdateVariantDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: variantDefaults(variant),
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { SKU_TAKEN: 'sku' },
    success: t('saved'),
  });
  // From the POS: its SKU, price and cost are changed there (the API refuses them here).
  const locked = stockFromPos(variant);
  const submit = onSubmit(async (v) => {
    await update({
      variables: {
        id: variant.id,
        withCost,
        input: locked
          ? { compareAtPrice: v.compareAtPrice, lowStockThreshold: v.lowStockThreshold }
          : {
              sku: v.sku,
              price: v.price,
              compareAtPrice: v.compareAtPrice,
              lowStockThreshold: v.lowStockThreshold,
              ...(withCost ? { cost: v.cost } : {}),
            },
      },
    });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('editTitle', { sku: variant.sku, size: sizeLabel(variant.size) })}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="lg"
    >
      {locked ? (
        <LockedValue label={t('sku')} hint={tp('editInPos')}>
          {variant.sku}
        </LockedValue>
      ) : (
        <FormField
          {...form.register('sku')}
          label={t('sku')}
          error={errors.sku?.message}
          required
        />
      )}
      <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
        {locked ? (
          <LockedValue label={t('priceTzs')} hint={tp('editInPos')}>
            <Money amount={variant.price} />
          </LockedValue>
        ) : (
          <FormField
            {...form.register('price')}
            label={t('priceTzs')}
            hint={t('usesProductPrice', { price: formatTzs(productPrice) })}
            inputMode="numeric"
            error={errors.price?.message}
          />
        )}
        <FormField
          {...form.register('compareAtPrice')}
          label={t('compareAtPriceTzs')}
          inputMode="numeric"
          error={errors.compareAtPrice?.message}
        />
        {withCost && locked ? (
          <LockedValue label={t('costTzs')} hint={tp('editInPos')}>
            <Money amount={variant.cost} />
          </LockedValue>
        ) : withCost ? (
          <FormField
            {...form.register('cost')}
            label={t('costTzs')}
            inputMode="numeric"
            error={errors.cost?.message}
          />
        ) : null}
      </SimpleGrid>
      <FormField
        {...form.register('lowStockThreshold')}
        label={t('lowStockThreshold')}
        hint={t('lowStockThresholdHint')}
        inputMode="numeric"
        error={errors.lowStockThreshold?.message}
      />
    </FormDialog>
  );
}
