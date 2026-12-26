'use client';

import { useMutation } from '@apollo/client/react';
import { Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { SelectField } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import {
  CreatePrintedProductDocument,
  type ProductFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts, type FormTexts } from '@/lib/form/texts';
import { zLocalized, zWhole } from '@/lib/form/zod';
import { useLocalized } from '@/lib/localized';
import { useCategoryOptions } from './use-categories';

const designSchema = (t: FormTexts) =>
  z.object({
    name: zLocalized(t, 120),
    printFee: zWhole(t),
    categoryId: z.string(),
  });

/**
 * A printed-on-demand design on a plain POS shirt: its name, print fee and (optionally) category.
 * It sells the shirt's sizes, colours and stock, costs the shirt's POS price + the print fee, and
 * starts as a draft: the page then asks for photos before publishing.
 */
export function PrintedDesignDialog({
  base,
  open,
  onClose,
}: {
  base: ProductFieldsFragment;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('pos');
  const tc = useTranslations('catalogue');
  const texts = useFormTexts();
  const text = useLocalized();
  const schema = useMemo(() => designSchema(texts), [texts]);
  const withCost = useWithCost();
  const categories = useCategoryOptions();
  const router = useRouter();
  const href = useAdminHref();
  const [create] = useMutation(CreatePrintedProductDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: { sw: '', en: '' },
      printFee: '',
      categoryId: base.category?.id ?? '',
    },
  });
  const { failure, onSubmit } = useApiForm(form, {
    // The slug is made from the English name.
    codeFields: { SLUG_TAKEN: 'name.en' },
    success: t('created'),
  });
  const submit = onSubmit(async (v) => {
    const { data } = await create({
      variables: {
        withCost,
        input: {
          baseProductId: base.id,
          name: v.name,
          printFee: v.printFee,
          categoryId: v.categoryId || undefined,
        },
      },
    });
    if (!data) return;
    onClose();
    router.push(href(`/catalogue/${data.createPrintedProduct.id}`));
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={t('newDesign')}
      onSubmit={submit}
      submitLabel={t('create')}
      submitting={isSubmitting}
      failure={failure}
      size="lg"
    >
      <Text fontSize="sm" color="fg.muted">
        {t('newDesignIntro')} ({text(base.name)})
      </Text>
      <LocalizedFields
        name="name"
        label={t('designName')}
        register={form.register}
        errors={errors}
        required
      />
      <FormField
        {...form.register('printFee')}
        label={t('printFeeTzs')}
        hint={t('printFeeHint')}
        inputMode="numeric"
        error={errors.printFee?.message}
        required
      />
      <SelectField
        {...form.register('categoryId')}
        label={tc('category')}
        placeholder={tc('chooseCategory')}
        options={categories.options}
        error={errors.categoryId?.message}
      />
    </FormDialog>
  );
}
