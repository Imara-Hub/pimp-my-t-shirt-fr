'use client';

import { useMutation } from '@apollo/client/react';
import { Fieldset, SimpleGrid, Text, Wrap } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { CheckboxField, SelectField } from '@/components/form/fields';
import { AddVariantsDocument, type ProductFieldsFragment } from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { useLocalized } from '@/lib/localized';
import { sizeLabel } from '@/lib/sizes';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import { addVariantsSchema, missingSizes } from './variant-forms';

/** Adds sizes in one colour. Prices left empty use the product's; the API suggests the SKUs. */
export function AddVariantsDialog({
  product,
  open,
  onClose,
}: {
  product: ProductFieldsFragment;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('catalogue.variants');
  const texts = useFormTexts();
  const schema = useMemo(() => addVariantsSchema(texts), [texts]);
  const withCost = useWithCost();
  const text = useLocalized();
  const [addVariants] = useMutation(AddVariantsDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      colourId: product.colours[0]?.id ?? '',
      sizes: [],
      price: '',
      compareAtPrice: '',
      cost: '',
    },
  });
  const { failure, onSubmit } = useApiForm(form, { success: t('added') });
  const colourId = useWatch({ control: form.control, name: 'colourId' });
  const free = missingSizes(product.variants, colourId);

  const submit = onSubmit(async (v) => {
    await addVariants({
      variables: {
        productId: product.id,
        withCost,
        variants: v.sizes.map((size) => ({
          colourId: v.colourId,
          size,
          ...(v.price !== null ? { price: v.price } : {}),
          ...(v.compareAtPrice !== null ? { compareAtPrice: v.compareAtPrice } : {}),
          ...(withCost && v.cost !== null ? { cost: v.cost } : {}),
        })),
      },
    });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="lg"
    >
      <SelectField
        {...form.register('colourId', { onChange: () => form.setValue('sizes', []) })}
        label={t('colour')}
        options={product.colours.map((c) => ({ value: c.id, label: text(c.name) }))}
        error={errors.colourId?.message}
        required
      />
      <Controller
        control={form.control}
        name="sizes"
        render={({ field, fieldState }) => (
          <Fieldset.Root invalid={!!fieldState.error}>
            <Fieldset.Legend>{t('sizes')}</Fieldset.Legend>
            {free.length === 0 ? <Text color="fg.muted">{t('allSizesAdded')}</Text> : null}
            <Wrap gap="4">
              {free.map((size) => (
                <CheckboxField
                  key={size}
                  label={sizeLabel(size)}
                  checked={field.value.includes(size)}
                  onChange={(on) =>
                    field.onChange(
                      on ? [...field.value, size] : field.value.filter((s) => s !== size),
                    )
                  }
                />
              ))}
            </Wrap>
            <Fieldset.ErrorText>{fieldState.error?.message}</Fieldset.ErrorText>
          </Fieldset.Root>
        )}
      />
      <Text fontSize="sm" color="fg.muted">
        {t('pricesHint')}
      </Text>
      <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
        <FormField
          {...form.register('price')}
          label={t('priceTzs')}
          inputMode="numeric"
          error={errors.price?.message}
        />
        <FormField
          {...form.register('compareAtPrice')}
          label={t('compareAtPriceTzs')}
          inputMode="numeric"
          error={errors.compareAtPrice?.message}
        />
        {withCost ? (
          <FormField
            {...form.register('cost')}
            label={t('costTzs')}
            inputMode="numeric"
            error={errors.cost?.message}
          />
        ) : null}
      </SimpleGrid>
    </FormDialog>
  );
}
