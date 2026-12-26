'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  HStack,
  Image,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { EmptyText } from '@/components/admin/EmptyText';
import { ImageChooser } from '@/components/admin/ImageChooser';
import { QueryState } from '@/components/admin/QueryState';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { applyImageChange } from '@/features/admin-uploads/image-change';
import {
  ContentBannersDocument,
  CreateBannerDocument,
  DeleteBannerDocument,
  UpdateBannerDocument,
  type BannerFieldsFragment,
} from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { asLocalizedInput, asInput } from '@/lib/form/zod';
import { useLocalized } from '@/lib/localized';
import { isoToShopDateTime } from '@/lib/shop-dates';
import { BANNER_PALETTE, bannerState } from './banner-state';
import { bannerSchema } from './content-forms';

const MAX_BANNERS = 20;

/** Home page banners (slides), in order, with why each is or is not showing. */
export function BannersTab() {
  const t = useTranslations('content.banners');
  const text = useLocalized();
  const dateTime = useDateTime();
  const { data, error, refetch } = useQuery(ContentBannersDocument);
  const [dialog, setDialog] = useState<{ banner?: BannerFieldsFragment } | null>(null);
  const [deleting, setDeleting] = useState<BannerFieldsFragment | null>(null);
  const list = data?.contentBanners;
  return (
    <Stack gap="4" pt="4">
      <HStack justify="space-between" align="start" gap="4">
        <Text fontSize="sm" color="fg.muted">
          {t('intro')}
        </Text>
        <Button
          size="sm"
          onClick={() => setDialog({})}
          disabled={(list?.length ?? 0) >= MAX_BANNERS}
        >
          {t('add')}
        </Button>
      </HStack>
      {!list ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : list.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <Table.ScrollArea
          borderWidth="1px"
          borderColor="border.muted"
          rounded="2xl"
          bg="bg"
          shadow="xs"
        >
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('banner')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('link')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('dates')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('sortOrder')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                <Table.ColumnHeader />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {list.map((b) => {
                const state = bannerState(b);
                return (
                  <Table.Row key={b.id}>
                    <Table.Cell>
                      <HStack gap="3">
                        <Image
                          src={b.imageThumbnailUrl}
                          alt=""
                          w="20"
                          h="12"
                          objectFit="cover"
                          rounded="sm"
                        />
                        <Box>
                          <Text fontWeight="medium">{text(b.title)}</Text>
                          {b.text ? (
                            <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                              {text(b.text)}
                            </Text>
                          ) : null}
                        </Box>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell fontFamily="mono" fontSize="xs">
                      {b.link ?? '—'}
                    </Table.Cell>
                    <Table.Cell fontSize="xs">
                      {b.startsAt || b.endsAt
                        ? `${b.startsAt ? dateTime(b.startsAt) : '…'} – ${b.endsAt ? dateTime(b.endsAt) : '…'}`
                        : t('always')}
                    </Table.Cell>
                    <Table.Cell textAlign="end">{b.sortOrder}</Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={BANNER_PALETTE[state]}>{t(`state.${state}`)}</Badge>
                    </Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap">
                      <Button size="xs" variant="outline" onClick={() => setDialog({ banner: b })}>
                        {t('edit')}
                      </Button>{' '}
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => setDeleting(b)}
                      >
                        {t('delete')}
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      {dialog ? <BannerDialog banner={dialog.banner} onClose={() => setDialog(null)} /> : null}
      {deleting ? <DeleteBannerDialog banner={deleting} onClose={() => setDeleting(null)} /> : null}
    </Stack>
  );
}

function BannerDialog({ banner, onClose }: { banner?: BannerFieldsFragment; onClose: () => void }) {
  const t = useTranslations('content.banners');
  const texts = useFormTexts();
  const client = useApolloClient();
  const schema = useMemo(() => bannerSchema(texts, Boolean(banner)), [texts, banner]);
  const [create] = useMutation(CreateBannerDocument, { refetchQueries: [ContentBannersDocument] });
  const [update] = useMutation(UpdateBannerDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: asLocalizedInput(banner?.title),
      text: asLocalizedInput(banner?.text),
      buttonLabel: asLocalizedInput(banner?.buttonLabel),
      link: banner?.link ?? '',
      sortOrder: asInput(banner?.sortOrder),
      active: banner?.active ?? true,
      startsAt: isoToShopDateTime(banner?.startsAt),
      endsAt: isoToShopDateTime(banner?.endsAt),
      image: undefined,
      mobileImage: undefined,
    },
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { UPLOAD_NOT_USABLE: 'image' },
    success: banner ? t('saved') : t('added'),
  });
  const submit = onSubmit(async (v) => {
    // Files are uploaded only now, when the banner is saved.
    const imageUploadId = await applyImageChange(client, v.image, 'BANNER_IMAGE');
    const mobileImageUploadId = await applyImageChange(client, v.mobileImage, 'BANNER_IMAGE');
    const fields = {
      title: v.title,
      text: v.text,
      buttonLabel: v.buttonLabel,
      link: v.link,
      active: v.active,
      startsAt: v.startsAt,
      endsAt: v.endsAt,
      ...(v.sortOrder !== null ? { sortOrder: v.sortOrder } : {}),
      ...(mobileImageUploadId !== undefined ? { mobileImageUploadId } : {}),
    };
    if (banner) {
      await update({
        variables: {
          id: banner.id,
          input: { ...fields, ...(imageUploadId ? { imageUploadId } : {}) },
        },
      });
    } else {
      await create({ variables: { input: { ...fields, imageUploadId: imageUploadId! } } });
    }
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={banner ? t('edit') : t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="xl"
    >
      <Controller
        control={form.control}
        name="image"
        render={({ field, fieldState }) => (
          <ImageChooser
            label={t('image')}
            hint={t('imageHint')}
            currentUrl={banner?.imageThumbnailUrl}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
            required
            wide
          />
        )}
      />
      <Controller
        control={form.control}
        name="mobileImage"
        render={({ field, fieldState }) => (
          <ImageChooser
            label={t('mobileImage')}
            hint={t('mobileImageHint')}
            currentUrl={banner?.mobileImageThumbnailUrl}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <LocalizedFields
        name="title"
        label={t('titleField')}
        register={form.register}
        errors={errors}
        required
      />
      <LocalizedFields
        name="text"
        label={t('text')}
        register={form.register}
        errors={errors}
        multiline
      />
      <LocalizedFields
        name="buttonLabel"
        label={t('buttonLabel')}
        register={form.register}
        errors={errors}
      />
      <FormField
        {...form.register('link')}
        label={t('link')}
        hint={t('linkHint')}
        error={errors.link?.message}
      />
      <SimpleGrid columns={{ base: 1, md: 3 }} gap="4">
        <FormField
          {...form.register('startsAt')}
          type="datetime-local"
          label={t('startsAt')}
          hint={t('dateHint')}
          error={errors.startsAt?.message}
        />
        <FormField
          {...form.register('endsAt')}
          type="datetime-local"
          label={t('endsAt')}
          hint={t('dateHint')}
          error={errors.endsAt?.message}
        />
        <FormField
          {...form.register('sortOrder')}
          label={t('sortOrder')}
          hint={t('sortOrderHint')}
          inputMode="numeric"
          error={errors.sortOrder?.message}
        />
      </SimpleGrid>
      <FormSwitch control={form.control} name="active" label={t('activeLabel')} />
    </FormDialog>
  );
}

function DeleteBannerDialog({
  banner,
  onClose,
}: {
  banner: BannerFieldsFragment;
  onClose: () => void;
}) {
  const t = useTranslations('content.banners');
  const text = useLocalized();
  const [remove] = useMutation(DeleteBannerDocument, { refetchQueries: [ContentBannersDocument] });
  return (
    <ConfirmDialog
      title={t('deleteTitle')}
      message={t('deleteConfirm', { title: text(banner.title) })}
      confirmLabel={t('delete')}
      success={t('deleted')}
      run={() => remove({ variables: { id: banner.id } })}
      onClose={onClose}
    />
  );
}
