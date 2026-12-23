'use client';

import { useQuery } from '@apollo/client/react';
import {
  Button,
  Field,
  HStack,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type UseFormRegister,
} from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { Money } from '@/components/admin/Money';
import { Section } from '@/components/admin/Section';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import {
  LiveProductChoicesDocument,
  type CreateLiveSessionInput,
  type LiveSessionFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { useLocalized } from '@/lib/localized';
import { useDebounced } from '@/lib/use-debounced';
import { emptyLiveProduct, liveDefaults, liveSchema, type LiveValues } from './live-form';
import { MAX_LIVE_PRODUCTS } from './live-rules';

type Schema = ReturnType<typeof liveSchema>;

/** A product already in the session: its name, for the picker when it is not in the search. */
interface Known {
  id: string;
  name: { sw: string; en: string };
  price: number;
}

/**
 * Create or change a session: title, times (shop time), switches and 1 or 2 products with their
 * live price and limits. The server checks everything again; its refusals are marked per field.
 */
export function LiveForm({
  session,
  onSave,
  submitLabel,
  disabled,
}: {
  session?: LiveSessionFieldsFragment;
  onSave: (input: CreateLiveSessionInput) => Promise<void>;
  submitLabel: string;
  disabled?: boolean;
}) {
  const t = useTranslations('live.form');
  const texts = useFormTexts();
  const schema = useMemo(() => liveSchema(texts), [texts]);
  const form = useForm<z.input<Schema>, unknown, z.output<Schema>>({
    resolver: zodResolver(schema),
    defaultValues: liveDefaults(session),
  });
  const products = useFieldArray({ control: form.control, name: 'products' });
  const { failure, onSubmit } = useApiForm(form);
  const known: Known[] = (session?.products ?? []).map((p) => ({
    id: p.product.id,
    name: p.product.name,
    price: p.product.price,
  }));
  // After a save the page shows the session again (the edit form is remounted with it).
  const submit = onSubmit(onSave);
  const { errors, isSubmitting } = form.formState;
  const { register, control } = form;
  // A problem with the list itself (none chosen), not with one of its products.
  const listError = errors.products?.root?.message ?? errors.products?.message;
  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={disabled}>
        <Stack gap="6">
          {failure ? <FormAlert>{failure}</FormAlert> : null}
          <Section title={t('session')}>
            <Stack gap="4">
              <LocalizedFields
                name="title"
                label={t('title')}
                register={register}
                errors={errors}
                required
              />
              <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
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
                  hint={t('endsAtHint')}
                  error={errors.endsAt?.message}
                />
              </SimpleGrid>
              <FormSwitch
                control={control}
                name="payOnDeliveryEnabled"
                label={t('payOnDelivery')}
              />
              <FormSwitch control={control} name="discountsAllowed" label={t('discountsAllowed')} />
            </Stack>
          </Section>
          <Section
            title={t('products')}
            actions={
              products.fields.length < MAX_LIVE_PRODUCTS ? (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => products.append(emptyLiveProduct())}
                >
                  {t('addProduct')}
                </Button>
              ) : null
            }
          >
            <Stack gap="5">
              {listError ? <FormAlert>{listError}</FormAlert> : null}
              {products.fields.map((row, i) => (
                <Stack key={row.id} gap="3" borderWidth="1px" rounded="md" p="3">
                  <ProductPicker
                    index={i}
                    control={control}
                    register={register}
                    known={known}
                    error={errors.products?.[i]?.productId?.message}
                  />
                  <SimpleGrid columns={{ base: 1, md: 3 }} gap="3">
                    <FormField
                      {...register(`products.${i}.livePrice`)}
                      label={t('livePrice')}
                      inputMode="numeric"
                      error={errors.products?.[i]?.livePrice?.message}
                      required
                    />
                    <FormField
                      {...register(`products.${i}.quantityLimit`)}
                      label={t('quantityLimit')}
                      hint={t('noLimitHint')}
                      inputMode="numeric"
                      error={errors.products?.[i]?.quantityLimit?.message}
                    />
                    <FormField
                      {...register(`products.${i}.maxPerBuyer`)}
                      label={t('maxPerBuyer')}
                      hint={t('noLimitHint')}
                      inputMode="numeric"
                      error={errors.products?.[i]?.maxPerBuyer?.message}
                    />
                  </SimpleGrid>
                  {products.fields.length > 1 ? (
                    <HStack justify="end">
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => products.remove(i)}
                      >
                        {t('removeProduct')}
                      </Button>
                    </HStack>
                  ) : null}
                </Stack>
              ))}
            </Stack>
          </Section>
          {disabled ? null : (
            <HStack>
              <Button type="submit" loading={isSubmitting}>
                {submitLabel}
              </Button>
            </HStack>
          )}
        </Stack>
      </fieldset>
    </form>
  );
}

/** Search the catalogue and choose one product (archived ones cannot be sold). */
function ProductPicker({
  index,
  control,
  register,
  known,
  error,
}: {
  index: number;
  control: Control<LiveValues, unknown, z.output<Schema>>;
  register: UseFormRegister<LiveValues>;
  known: Known[];
  error?: string;
}) {
  const t = useTranslations('live.form');
  const ts = useTranslations('enums.productStatus');
  const text = useLocalized();
  const [search, setSearch] = useState('');
  const settled = useDebounced(search.trim());
  const { data } = useQuery(LiveProductChoicesDocument, {
    variables: { search: settled || undefined },
  });
  const chosen = useWatch({ control, name: `products.${index}.productId` });
  const found = (data?.catalogueProducts.edges ?? [])
    .map((e) => e.node)
    .filter((p) => p.status !== 'ARCHIVED');
  const options = [
    ...known
      .filter((k) => k.id === chosen && !found.some((p) => p.id === k.id))
      .map((k) => ({ ...k, status: null })),
    ...found,
  ];
  const current = options.find((p) => p.id === chosen);
  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap="3">
      <Field.Root>
        <Field.Label>{t('findProduct')}</Field.Label>
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('findPlaceholder')}
        />
      </Field.Root>
      <Field.Root invalid={Boolean(error)} required>
        <Field.Label>
          {t('product', { n: index + 1 })}
          <Field.RequiredIndicator />
        </Field.Label>
        <NativeSelect.Root>
          <NativeSelect.Field {...register(`products.${index}.productId`)}>
            <option value="">{t('chooseProduct')}</option>
            {options.map((p) => (
              <option key={p.id} value={p.id}>
                {text(p.name)}
                {p.status && p.status !== 'PUBLISHED' ? ` (${ts(p.status)})` : ''}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        {current ? (
          <Text fontSize="xs" color="fg.muted">
            {t('normalPrice')} <Money amount={current.price} />
          </Text>
        ) : null}
        <Field.ErrorText>{error}</Field.ErrorText>
      </Field.Root>
    </SimpleGrid>
  );
}
