'use client';

import { useApolloClient, useMutation } from '@apollo/client/react';
import { Button, SimpleGrid, Stack } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/FormAlert';
import { notifyError, notifySuccess } from '@/components/Toaster';
import { FormField } from '@/components/FormField';
import { SelectField } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { uploadImage } from '@/features/admin-uploads/upload-image';
import {
  AddProductColourDocument,
  CreateProductDocument,
  SetColourPhotosDocument,
  UpdateProductDocument,
  type ColourFamily,
  type ProductFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useErrorText } from '@/lib/use-error-text';
import { colourSchema } from './ColourDialog';
import { FirstColourFields, type ColourForm } from './FirstColourFields';
import { useFormTexts } from '@/lib/form/texts';
import {
  productDefaults,
  productSchema,
  type ProductFormInput,
  type ProductFormValues,
} from './product-form';
import { CategoryDialog } from './CategoriesPage';
import { useCategoryOptions } from './use-categories';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import { posLocks } from '@/features/admin-pos/pos-rules';
import { usePosConnected } from '@/features/admin-pos/use-pos-status';
import { LockedValue } from '@/components/admin/LockedValue';
import { Money } from '@/components/admin/Money';
import { useLocalized } from '@/lib/localized';

/**
 * Create a product (it starts as a draft), or edit an existing one's details and prices; `onSaved` runs
 * after an edit is saved (the edit dialog closes).
 */
export function ProductForm({
  product,
  onSaved,
}: {
  product?: ProductFieldsFragment;
  onSaved?: () => void;
}) {
  const t = useTranslations('catalogue');
  const texts = useFormTexts();
  const categoryLocked = posLocks(product ?? {}).category;
  const savedPrice = product?.price;
  const savedCompareAt = product?.compareAtPrice ?? null;
  const schema = useMemo(
    () =>
      productSchema(texts, {
        categoryLocked,
        saved:
          savedPrice === undefined
            ? undefined
            : { price: savedPrice, compareAtPrice: savedCompareAt },
      }),
    [texts, categoryLocked, savedPrice, savedCompareAt],
  );
  const withCost = useWithCost();
  const categories = useCategoryOptions();
  const router = useRouter();
  const href = useAdminHref();
  const client = useApolloClient();
  const errorText = useErrorText();
  const [create] = useMutation(CreateProductDocument);
  const [addColour] = useMutation(AddProductColourDocument);
  const [setPhotos] = useMutation(SetColourPhotosDocument);
  const colourRules = useMemo(() => colourSchema(texts), [texts]);
  const colourForm: ColourForm = useForm({
    resolver: zodResolver(colourRules),
    defaultValues: { name: { sw: '', en: '' }, family: '' as ColourFamily, hex: '#111111' },
  });
  const [files, setFiles] = useState<File[]>([]);
  const [photoFailure, setPhotoFailure] = useState<string | null>(null);
  const [update] = useMutation(UpdateProductDocument);
  const [newCategory, setNewCategory] = useState(false);
  const tp = useTranslations('pos');
  const text = useLocalized();
  const locks = posLocks(product ?? {});
  // Categories come from the POS while it is connected: none are made here.
  const posConnected = usePosConnected();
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
      // The first colour is used when photos were picked or its name was started.
      const c = colourForm.getValues();
      const wantsColour = files.length > 0 || Boolean(c.name.sw.trim());
      if (wantsColour && !(await colourForm.trigger())) return;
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
      if (!data) return;
      const productId = data.createProduct.id;
      if (wantsColour) {
        // The product exists now: a failure below is reported, and the product page lets the
        // admin finish (never create the product again).
        try {
          const colour = colourRules.parse(colourForm.getValues());
          const added = await addColour({ variables: { productId, input: colour, withCost } });
          const colours = added.data?.addProductColour.colours ?? [];
          const colourId = colours[colours.length - 1]?.id;
          if (colourId && files.length) {
            const uploadIds: string[] = [];
            for (const file of files)
              uploadIds.push((await uploadImage(client, file, 'PRODUCT_PHOTO')).id);
            await setPhotos({ variables: { productId, colourId, uploadIds, withCost } });
            notifySuccess(t('photos.added', { count: uploadIds.length }));
          }
        } catch (error) {
          notifyError(t('firstColour.failed'), errorText(error));
        }
      }
      router.push(href(`/catalogue/${productId}`));
      return;
    }
    const { data } = await update({
      variables: {
        withCost,
        id: product.id,
        input: {
          // From the POS: name, price and cost are changed there (the API refuses them here).
          ...(locks.name ? {} : { name: v.name }),
          description: v.description,
          // From the POS (Plain or Printed): the category is set there.
          ...(locks.category ? {} : { categoryId: v.categoryId }),
          // An empty or unchanged slug keeps the current one.
          ...(v.slug && v.slug !== product.slug ? { slug: v.slug } : {}),
          ...(locks.prices ? {} : { price: v.price }),
          // Sent only when changed: an unchanged "was" price is not checked again (a POS price
          // change must not block saving the description).
          ...(v.compareAtPrice !== (product.compareAtPrice ?? null)
            ? { compareAtPrice: v.compareAtPrice }
            : {}),
          ...(withCost && !locks.prices ? { cost: v.cost } : {}),
          ...(locks.design && v.printFee !== null && v.printFee !== product.printFee
            ? { printFee: v.printFee }
            : {}),
        },
      },
    });
    // Show what was saved (the API may change the slug, e.g. add -2). Only after saving: other
    // changes to the product (photos, sizes) must not wipe what is being typed here.
    if (data) {
      form.reset(productDefaults(data.updateProduct));
      onSaved?.();
    }
  });

  const { errors, isSubmitting } = form.formState;
  return (
    <>
      <form onSubmit={submit} noValidate>
        <Stack gap="4">
          {failure ? <FormAlert>{failure}</FormAlert> : null}
          {locks.name && product ? (
            <LockedValue label={t('name')} hint={tp('editInPos')}>
              {text(product.name)}
            </LockedValue>
          ) : (
            <LocalizedFields
              name="name"
              label={t('name')}
              register={form.register}
              errors={errors}
              required
            />
          )}
          <LocalizedFields
            name="description"
            label={t('description')}
            register={form.register}
            errors={errors}
            multiline
          />
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            {locks.category && product ? (
              <LockedValue label={t('category')} hint={tp('categoryFromPos')}>
                {product.category ? text(product.category.name) : tp('noCategory')}
              </LockedValue>
            ) : (
              <Stack gap="1.5">
                <SelectField
                  {...form.register('categoryId')}
                  label={t('category')}
                  placeholder={t('chooseCategory')}
                  options={categories.options}
                  error={errors.categoryId?.message}
                  required
                />
                {posConnected ? null : (
                  <Button
                    size="xs"
                    variant="plain"
                    alignSelf="start"
                    px="0"
                    fontWeight="semibold"
                    textDecoration="underline"
                    onClick={() => setNewCategory(true)}
                  >
                    + {t('newCategory')}
                  </Button>
                )}
              </Stack>
            )}
            <FormField
              {...form.register('slug')}
              label={t('slug')}
              hint={product ? t('slugHintEdit') : t('slugHintNew')}
              error={errors.slug?.message}
            />
          </SimpleGrid>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
            {locks.prices && product ? (
              <LockedValue
                label={t('priceTzs')}
                hint={locks.design ? tp('priceFromPos') : tp('editInPos')}
              >
                <Money amount={product.price} />
              </LockedValue>
            ) : (
              <FormField
                {...form.register('price')}
                label={t('priceTzs')}
                inputMode="numeric"
                error={errors.price?.message}
                required
              />
            )}
            {locks.design ? (
              <FormField
                {...form.register('printFee')}
                label={tp('printFeeTzs')}
                hint={tp('printFeeHint')}
                inputMode="numeric"
                error={errors.printFee?.message}
                required
              />
            ) : null}
            <FormField
              {...form.register('compareAtPrice')}
              label={t('compareAtPriceTzs')}
              hint={t('compareAtHint')}
              inputMode="numeric"
              error={errors.compareAtPrice?.message}
            />
            {withCost && locks.prices && product ? (
              <LockedValue label={t('costTzs')} hint={tp('editInPos')}>
                <Money amount={product.cost} />
              </LockedValue>
            ) : withCost ? (
              <FormField
                {...form.register('cost')}
                label={t('costTzs')}
                hint={t('costHint')}
                inputMode="numeric"
                error={errors.cost?.message}
              />
            ) : null}
          </SimpleGrid>
          {product ? null : (
            <FirstColourFields
              form={colourForm}
              files={files}
              onFiles={setFiles}
              failure={photoFailure}
              onFailure={setPhotoFailure}
              disabled={isSubmitting}
            />
          )}
          <Button type="submit" alignSelf="start" loading={isSubmitting}>
            {product ? t('saveDetails') : t('createProduct')}
          </Button>
        </Stack>
      </form>
      {newCategory ? (
        <CategoryDialog
          onClose={() => setNewCategory(false)}
          onCreated={(id) => form.setValue('categoryId', id, { shouldValidate: true })}
        />
      ) : null}
    </>
  );
}
