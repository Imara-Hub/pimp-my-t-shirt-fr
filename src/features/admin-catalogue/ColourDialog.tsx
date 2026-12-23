'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { SelectField } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import {
  AddProductColourDocument,
  UpdateProductColourDocument,
  type ColourFamily,
  type ProductFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts, type FormTexts } from '@/lib/form/texts';
import { zLocalized } from '@/lib/form/zod';
import { useWithCost } from '@/features/admin-shell/use-with-cost';

export const COLOUR_FAMILIES: readonly ColourFamily[] = [
  'BLACK',
  'WHITE',
  'GREY',
  'NAVY',
  'BLUE',
  'RED',
  'MAROON',
  'GREEN',
  'YELLOW',
  'ORANGE',
  'PINK',
  'PURPLE',
  'BROWN',
  'BEIGE',
  'MULTI',
];

export const colourSchema = (t: FormTexts) =>
  z.object({
    name: zLocalized(t, 60),
    family: z.enum(COLOUR_FAMILIES as [ColourFamily, ...ColourFamily[]], { message: t.required }),
    hex: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^#[0-9a-f]{6}$/, t.hexColour),
  });

type Colour = ProductFieldsFragment['colours'][number];

/** Add a colour to a product, or edit one (name in both languages, colour group, swatch). */
export function ColourDialog({
  productId,
  colour,
  open,
  onClose,
}: {
  productId: string;
  colour?: Colour;
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('catalogue.colours');
  const tf = useTranslations('enums.colourFamily');
  const texts = useFormTexts();
  const schema = useMemo(() => colourSchema(texts), [texts]);
  const withCost = useWithCost();
  const [add] = useMutation(AddProductColourDocument);
  const [update] = useMutation(UpdateProductColourDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: { sw: colour?.name.sw ?? '', en: colour?.name.en ?? '' },
      family: colour?.family ?? ('' as ColourFamily),
      hex: colour?.hex ?? '#',
    },
  });
  const { failure, onSubmit } = useApiForm(form, { success: colour ? t('saved') : t('added') });
  const submit = onSubmit(async (input) => {
    if (colour) await update({ variables: { productId, colourId: colour.id, input, withCost } });
    else await add({ variables: { productId, input, withCost } });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  const hex = useWatch({ control: form.control, name: 'hex' });
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={colour ? t('edit') : t('add')}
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
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
        <SelectField
          {...form.register('family')}
          label={t('family')}
          hint={t('familyHint')}
          placeholder={t('chooseFamily')}
          options={COLOUR_FAMILIES.map((f) => ({ value: f, label: tf(f) }))}
          error={errors.family?.message}
          required
        />
        <FormField
          {...form.register('hex')}
          label={t('hex')}
          hint={t('hexHint')}
          error={errors.hex?.message}
          required
          style={
            /^#[0-9a-fA-F]{6}$/.test(hex) ? { borderInlineStart: `1.5rem solid ${hex}` } : undefined
          }
        />
      </SimpleGrid>
    </FormDialog>
  );
}
