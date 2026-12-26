'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import {
  Box,
  Button,
  FileUpload,
  Flex,
  Grid,
  HStack,
  Image,
  Link,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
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
        <Grid templateColumns={{ base: '1fr', lg: '220px 1fr' }} gap="6" alignItems="start">
          <SettingsNav />
          <Stack gap="6" minW="0">
            <LogoSection settings={settings} />
            <SettingsForm settings={settings} />
          </Stack>
        </Grid>
      )}
    </Stack>
  );
}

const PARTS = ['logo', 'shop', 'pickup', 'orders', 'pod', 'delivery'] as const;

/** Links to each settings card (sticky beside them on wide screens). */
function SettingsNav() {
  const t = useTranslations('settings');
  return (
    <Box
      as="nav"
      aria-label={t('parts')}
      position={{ lg: 'sticky' }}
      top={{ lg: '24' }}
      p="2"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      bg="bg"
      shadow="xs"
      overflowX={{ base: 'auto', lg: 'visible' }}
    >
      <Flex direction={{ base: 'row', lg: 'column' }} gap="1">
        {PARTS.map((part) => (
          <Link
            key={part}
            href={`#settings-${part}`}
            px="3"
            py="2"
            rounded="xl"
            fontSize="sm"
            fontWeight="medium"
            color="fg.muted"
            whiteSpace="nowrap"
            textDecoration="none"
            _hover={{ bg: 'bg.muted', color: 'fg' }}
          >
            {t(`part.${part}`)}
          </Link>
        ))}
      </Flex>
    </Box>
  );
}

export function LogoSection({ settings }: { settings: ShopSettingsFieldsFragment }) {
  const t = useTranslations('settings.logo');
  const client = useApolloClient();
  const [update] = useMutation(UpdateShopSettingsDocument);
  const action = useApiAction();
  // The upload box keeps the file it was given and refuses the same file again (e.g. after a failed
  // upload or removing the logo): a fresh box per pick.
  const [picker, setPicker] = useState(0);
  const setLogo = (file: File) =>
    void action.run(async () => {
      const upload = await uploadImage(client, file, 'SHOP_LOGO');
      await update({ variables: { input: { logoUploadId: upload.id } } });
    }, t('saved'));
  return (
    <Section id="settings-logo" title={t('title')}>
      <Stack gap="3">
        <HStack gap="5" align="center">
          {settings.logoThumbnailUrl ? (
            <Image
              src={settings.logoThumbnailUrl}
              alt={t('alt')}
              boxSize="24"
              objectFit="contain"
              borderWidth="1px"
              borderColor="border.muted"
              rounded="2xl"
              bg="bg.subtle"
              p="2"
            />
          ) : (
            <Box
              boxSize="24"
              rounded="2xl"
              borderWidth="2px"
              borderStyle="dashed"
              borderColor="border"
              bg="bg.subtle"
            />
          )}
          <Stack gap="2">
            <FileUpload.Root
              accept={[...IMAGE_TYPES]}
              maxFiles={1}
              disabled={action.pending}
              key={picker}
              onFileAccept={(e) => {
                setPicker((n) => n + 1);
                if (e.files[0]) setLogo(e.files[0]);
              }}
              onFileReject={() => {
                setPicker((n) => n + 1);
                void action.run(() => Promise.reject(new ApiError('INVALID_FILE_TYPE')));
              }}
            >
              <FileUpload.HiddenInput aria-label={t('upload')} />
              <FileUpload.Trigger asChild>
                <Button size="sm" rounded="full" variant="outline" loading={action.pending}>
                  {t(settings.logoUploadId ? 'replace' : 'upload')}
                </Button>
              </FileUpload.Trigger>
            </FileUpload.Root>
            {settings.logoUploadId ? (
              <Button
                size="sm"
                variant="ghost"
                rounded="full"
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
  const { errors, isSubmitting, isDirty } = form.formState;
  const { register, control } = form;
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="6">
        {failure ? <FormAlert>{failure}</FormAlert> : null}
        <Section id="settings-shop" title={t('shop')}>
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
        <Section id="settings-pickup" title={t('pickup')}>
          <Stack gap="4">
            <Box p="4" rounded="xl" bg="bg.subtle">
              <FormSwitch control={control} name="pickupEnabled" label={t('pickupEnabled')} />
            </Box>
            <LocalizedFields
              name="pickupAddress"
              label={t('pickupAddress')}
              register={register}
              errors={errors}
              multiline
            />
          </Stack>
        </Section>
        <Section id="settings-orders" title={t('ordersTitle')}>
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
        <Section id="settings-pod" title={t('payOnDelivery')}>
          <Stack gap="4">
            <Box p="4" rounded="xl" bg="bg.subtle">
              <FormSwitch
                control={control}
                name="payOnDeliveryEnabled"
                label={t('payOnDeliveryEnabled')}
              />
            </Box>
            <FormField
              {...register('payOnDeliveryMaxAmount')}
              label={t('payOnDeliveryMaxAmount')}
              hint={t('payOnDeliveryMaxAmountHint')}
              inputMode="numeric"
              error={errors.payOnDeliveryMaxAmount?.message}
            />
          </Stack>
        </Section>
        <Section id="settings-delivery" title={t('delivery')}>
          <FormField
            {...register('freeDeliveryMinAmount')}
            label={t('freeDeliveryMinAmount')}
            hint={t('freeDeliveryMinAmountHint')}
            inputMode="numeric"
            error={errors.freeDeliveryMinAmount?.message}
          />
        </Section>
        {/* Stays in view at the bottom while scrolling, and says when there is something to save. */}
        <HStack
          position="sticky"
          bottom="4"
          zIndex="docked"
          gap="4"
          justify="space-between"
          wrap="wrap"
          ps="5"
          pe="2"
          py="2"
          rounded="full"
          bg="gray.900"
          color="white"
          shadow="lg"
        >
          <HStack gap="2.5">
            <Box
              boxSize="2.5"
              rounded="full"
              bg={isDirty ? '#ffc53d' : 'green.400'}
              aria-hidden="true"
            />
            <Text fontSize="sm" fontWeight="medium">
              {isDirty ? t('unsaved') : t('updatedAt', { at: dateTime(savedAt) })}
            </Text>
          </HStack>
          <Button
            type="submit"
            rounded="full"
            bg="#ffc53d"
            color="gray.900"
            _hover={{ bg: '#f5b71f' }}
            loading={isSubmitting}
          >
            {t('save')}
          </Button>
        </HStack>
      </Stack>
    </form>
  );
}
