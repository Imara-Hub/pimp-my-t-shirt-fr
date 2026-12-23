'use client';

import { useMutation } from '@apollo/client/react';
import { Button, SimpleGrid, Stack } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { SelectField } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import {
  CreateProductDocument,
  UpdateProductDocument,
  type ProductFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import {
  productDefaults,
  productSchema,
  type ProductFormInput,
  type ProductFormValues,
} from './product-form';
import { useCategoryOptions } from './use-categories';
import { useWithCost } from '@/features/admin-shell/use-with-cost';

/** Create a product (it starts as a draft), or edit an existing one's details and prices. */
export function ProductForm({ product }: { product?: ProductFieldsFragment }) {
  const t = useTranslations('catalogue');
  const texts = useFormTexts();
  const schema = useMemo(() => productSchema(texts), [texts]);
  const withCost = useWithCost();
  const categories = useCategoryOptions();
  const router = useRouter();
  const href = useAdminHref();
  const [create] = useMutation(CreateProductDocument);
  const [update] = useMutation(UpdateProductDocument);
  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: productDefaults(product),
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { SLUG_TAKEN: 'slug' },
    success: product ? t('saved') : undefined,
  });

  const submit = onSubmit(async (v) => {
    if (!product) {
      const { data } = await create({
        variables: {
          withCost,
          input: {
            name: v.name,
            description: v.description ?? undefined,
            categoryId: v.categoryId,
            slug: v.slug || undefined,
            price: v.price,
            compareAtPrice: v.compareAtPrice ?? undefined,
            ...(withCost && v.cost !== null ? { cost: v.cost } : {}),
          },
        },
      });
      if (data) router.push(href(`/catalogue/${data.createProduct.id}`));
      return;
    }
    const { data } = await update({
      variables: {
        withCost,
        id: product.id,
        input: {
          name: v.name,
          description: v.description,
          categoryId: v.categoryId,
          // An empty or unchanged slug keeps the current one.
          ...(v.slug && v.slug !== product.slug ? { slug: v.slug } : {}),
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          ...(withCost ? { cost: v.cost } : {}),
        },
      },
    });
    // Show what was saved (the API may change the slug, e.g. add -2). Only after saving: other
    // changes to the product (photos, sizes) must not wipe what is being typed here.
    if (data) form.reset(productDefaults(data.updateProduct));
  });

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="4">
        {failure ? <FormAlert>{failure}</FormAlert> : null}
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
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
          <SelectField
            {...form.register('categoryId')}
            label={t('category')}
            placeholder={t('chooseCategory')}
            options={categories.options}
            error={errors.categoryId?.message}
            required
          />
          <FormField
            {...form.register('slug')}
            label={t('slug')}
            hint={product ? t('slugHintEdit') : t('slugHintNew')}
            error={errors.slug?.message}
          />
        </SimpleGrid>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
          <FormField
            {...form.register('price')}
            label={t('priceTzs')}
            inputMode="numeric"
            error={errors.price?.message}
            required
          />
          <FormField
            {...form.register('compareAtPrice')}
            label={t('compareAtPriceTzs')}
            hint={t('compareAtHint')}
            inputMode="numeric"
            error={errors.compareAtPrice?.message}
          />
          {withCost ? (
            <FormField
              {...form.register('cost')}
              label={t('costTzs')}
              hint={t('costHint')}
              inputMode="numeric"
              error={errors.cost?.message}
            />
          ) : null}
        </SimpleGrid>
        <Button type="submit" alignSelf="start" loading={isSubmitting}>
          {product ? t('saveDetails') : t('createProduct')}
        </Button>
      </Stack>
    </form>
  );
}
