'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { Box, Button, FileUpload, HStack, Image, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { Section } from '@/components/admin/Section';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { IMAGE_TYPES, uploadImage } from '@/features/admin-uploads/upload-image';
import {
  ShopSettingsDocument,
  UpdateShopSettingsDocument,
  type ShopSettingsFieldsFragment,
} from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { useDateTime } from '@/lib/format';
import { useApiAction, useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { settingsDefaults, settingsSchema } from './settings-form';

/** Shop settings (OWNER). Every save is written to the audit log by the API. */
export function SettingsPage() {
  const t = useTranslations('settings');
  const { data, error, refetch } = useQuery(ShopSettingsDocument);
  const settings = data?.shopSettings;
  return (
    <Stack gap="6">
      <PageHeader title={t('title')} intro={t('intro')} />
      {!settings ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <LogoSection settings={settings} />
          <SettingsForm settings={settings} />
        </>
      )}
    </Stack>
  );
}

function LogoSection({ settings }: { settings: ShopSettingsFieldsFragment }) {
  const t = useTranslations('settings.logo');
  const client = useApolloClient();
  const [update] = useMutation(UpdateShopSettingsDocument);
  const action = useApiAction();
  const setLogo = (file: File) =>
    void action.run(async () => {
      const upload = await uploadImage(client, file, 'SHOP_LOGO');
      await update({ variables: { input: { logoUploadId: upload.id } } });
    }, t('saved'));
  return (
    <Section title={t('title')}>
      <Stack gap="3">
        <HStack gap="4" align="center">
          {settings.logoThumbnailUrl ? (
            <Image
              src={settings.logoThumbnailUrl}
              alt={t('alt')}
              boxSize="20"
              objectFit="contain"
              borderWidth="1px"
              rounded="md"
              bg="bg"
            />
          ) : (
            <Box boxSize="20" rounded="md" bg="bg.muted" />
          )}
          <Stack gap="2">
            <FileUpload.Root
              accept={[...IMAGE_TYPES]}
              maxFiles={1}
              disabled={action.pending}
              onFileAccept={(e) => e.files[0] && setLogo(e.files[0])}
              onFileReject={() =>
                void action.run(() => Promise.reject(new ApiError('INVALID_FILE_TYPE')))
              }
            >
              <FileUpload.HiddenInput aria-label={t('upload')} />
              <FileUpload.Trigger asChild>
                <Button size="sm" variant="outline" loading={action.pending}>
                  {t(settings.logoUploadId ? 'replace' : 'upload')}
                </Button>
              </FileUpload.Trigger>
            </FileUpload.Root>
            {settings.logoUploadId ? (
              <Button
                size="sm"
                variant="ghost"
                colorPalette="red"
                disabled={action.pending}
                onClick={() =>
                  void action.run(
                    () => update({ variables: { input: { logoUploadId: null } } }),
                    t('removed'),
                  )
                }
              >
                {t('remove')}
              </Button>
            ) : null}
          </Stack>
        </HStack>
        <Text fontSize="xs" color="fg.muted">
          {t('hint')}
        </Text>
        {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
      </Stack>
    </Section>
  );
}

function SettingsForm({ settings }: { settings: ShopSettingsFieldsFragment }) {
  const t = useTranslations('settings');
  const texts = useFormTexts();
  const dateTime = useDateTime();
  const schema = useMemo(() => settingsSchema(texts), [texts]);
  const [update] = useMutation(UpdateShopSettingsDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: settingsDefaults(settings),
  });
  const { failure, onSubmit } = useApiForm(form, { success: t('saved') });
  const [savedAt, setSavedAt] = useState(settings.updatedAt);
  const submit = onSubmit(async (values) => {
    // Every field is sent; null clears an optional one. The API audits only what changed.
    const { data } = await update({ variables: { input: values } });
    // Show what was saved (phones come back in E.164). Only after saving, never on other updates.
    if (data) {
      form.reset(settingsDefaults(data.updateShopSettings));
      setSavedAt(data.updateShopSettings.updatedAt);
    }
  });
  const { errors, isSubmitting } = form.formState;
  const { register, control } = form;
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="6">
        {failure ? <FormAlert>{failure}</FormAlert> : null}
        <Section title={t('shop')}>
          <Stack gap="4">
            <LocalizedFields
              name="name"
              label={t('name')}
              register={register}
              errors={errors}
              required
            />
            <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
              <FormField
                {...register('contacts.phone')}
                label={t('phone')}
                hint={t('phoneHint')}
                type="tel"
                error={errors.contacts?.phone?.message}
              />
              <FormField
                {...register('contacts.whatsapp')}
                label={t('whatsapp')}
                type="tel"
                error={errors.contacts?.whatsapp?.message}
              />
              <FormField
                {...register('contacts.email')}
                label={t('email')}
                type="email"
                error={errors.contacts?.email?.message}
              />
              <FormField
                {...register('contacts.instagram')}
                label={t('instagram')}
                hint={t('handleHint')}
                error={errors.contacts?.instagram?.message}
              />
              <FormField
                {...register('contacts.tiktok')}
                label={t('tiktok')}
                hint={t('handleHint')}
                error={errors.contacts?.tiktok?.message}
              />
            </SimpleGrid>
          </Stack>
        </Section>
        <Section title={t('pickup')}>
          <Stack gap="4">
            <FormSwitch control={control} name="pickupEnabled" label={t('pickupEnabled')} />
            <LocalizedFields
              name="pickupAddress"
              label={t('pickupAddress')}
              register={register}
              errors={errors}
              multiline
            />
          </Stack>
        </Section>
        <Section title={t('ordersTitle')}>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
            <FormField
              {...register('holdMinutes')}
              label={t('holdMinutes')}
              hint={t('holdMinutesHint')}
              inputMode="numeric"
              error={errors.holdMinutes?.message}
              required
            />
            <FormField
              {...register('depositPercent')}
              label={t('depositPercent')}
              hint={t('depositPercentHint')}
              inputMode="numeric"
              error={errors.depositPercent?.message}
              required
            />
            <FormField
              {...register('lowStockThreshold')}
              label={t('lowStockThreshold')}
              hint={t('lowStockThresholdHint')}
              inputMode="numeric"
              error={errors.lowStockThreshold?.message}
              required
            />
          </SimpleGrid>
        </Section>
        <Section title={t('payOnDelivery')}>
          <Stack gap="4">
            <FormSwitch
              control={control}
              name="payOnDeliveryEnabled"
              label={t('payOnDeliveryEnabled')}
            />
            <FormField
              {...register('payOnDeliveryMaxAmount')}
              label={t('payOnDeliveryMaxAmount')}
              hint={t('payOnDeliveryMaxAmountHint')}
              inputMode="numeric"
              error={errors.payOnDeliveryMaxAmount?.message}
            />
          </Stack>
        </Section>
        <Section title={t('delivery')}>
          <FormField
            {...register('freeDeliveryMinAmount')}
            label={t('freeDeliveryMinAmount')}
            hint={t('freeDeliveryMinAmountHint')}
            inputMode="numeric"
            error={errors.freeDeliveryMinAmount?.message}
          />
        </Section>
        <HStack gap="4">
          <Button type="submit" loading={isSubmitting}>
            {t('save')}
          </Button>
          <Text fontSize="sm" color="fg.muted">
            {t('updatedAt', { at: dateTime(savedAt) })}
          </Text>
        </HStack>
      </Stack>
    </form>
  );
}
