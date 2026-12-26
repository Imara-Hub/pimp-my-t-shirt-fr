'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { Box, Button, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { ImageChooser } from '@/components/admin/ImageChooser';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { applyImageChange } from '@/features/admin-uploads/image-change';
import {
  ContentInfoPagesDocument,
  SaveInfoPageDocument,
  type InfoPageFieldsFragment,
  type InfoPageKey,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { asLocalizedInput } from '@/lib/form/zod';
import { useFormTexts } from '@/lib/form/texts';
import { MAX_PAGE_SECTIONS, infoPageDefaults, infoPageSchema } from './content-forms';

/** Writes one info page: title, intro, sections of plain text, an image, published or not. */
export function InfoPageEditor({
  pageKey,
  onSaved,
}: {
  pageKey: InfoPageKey;
  /** In a dialog: no page title, and called after a save (to close it). */
  onSaved?: () => void;
}) {
  const { data, error, refetch } = useQuery(ContentInfoPagesDocument);
  if (!data) return <QueryState error={error} onRetry={() => void refetch()} />;
  const page = data.contentInfoPages.find((p) => p.key === pageKey);
  // Keyed by the saved version, so the form starts again from what was saved.
  return (
    <PageForm key={page?.updatedAt ?? 'new'} pageKey={pageKey} page={page} onSaved={onSaved} />
  );
}

function PageForm({
  pageKey,
  page,
  onSaved,
}: {
  pageKey: InfoPageKey;
  page?: InfoPageFieldsFragment;
  onSaved?: () => void;
}) {
  const t = useTranslations('content.pages');
  const texts = useFormTexts();
  const client = useApolloClient();
  const href = useAdminHref();
  const schema = useMemo(() => infoPageSchema(texts), [texts]);
  const [save] = useMutation(SaveInfoPageDocument, {
    refetchQueries: [ContentInfoPagesDocument],
    awaitRefetchQueries: true,
  });
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: infoPageDefaults(page),
  });
  const sections = useFieldArray({ control: form.control, name: 'sections' });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { UPLOAD_NOT_USABLE: 'image' },
    success: t('saved'),
  });
  const submit = onSubmit(async (v) => {
    const imageUploadId = await applyImageChange(client, v.image, 'PAGE_IMAGE');
    await save({
      variables: {
        key: pageKey,
        input: {
          title: v.title,
          intro: v.intro,
          sections: v.sections,
          published: v.published,
          ...(imageUploadId !== undefined ? { imageUploadId } : {}),
        },
      },
    });
    onSaved?.();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={submit} noValidate>
      <Stack gap="5" maxW="4xl">
        {onSaved ? null : (
          <PageHeader
            title={t(`key.${pageKey}`)}
            intro={t('editorIntro')}
            actions={
              <Link asChild fontSize="sm">
                <NextLink href={href('/storefront')}>{t('back')}</NextLink>
              </Link>
            }
          />
        )}
        <LocalizedFields
          name="title"
          label={t('titleField')}
          register={form.register}
          errors={errors}
          required
        />
        <LocalizedFields
          name="intro"
          label={t('introField')}
          register={form.register}
          errors={errors}
          multiline
        />
        <Controller
          control={form.control}
          name="image"
          render={({ field, fieldState }) => (
            <ImageChooser
              label={t('image')}
              hint={t(pageKey === 'SIZE_GUIDE' ? 'imageHintSizes' : 'imageHint')}
              currentUrl={page?.imageThumbnailUrl}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <Stack gap="4">
          <Text fontWeight="semibold">{t('sections')}</Text>
          <Text fontSize="sm" color="fg.muted">
            {t(pageKey === 'FAQ' ? 'sectionsHintFaq' : 'sectionsHint')}
          </Text>
          {sections.fields.map((s, i) => (
            <Box
              key={s.id}
              borderWidth="1px"
              borderColor="border.muted"
              rounded="xl"
              p="4"
              bg="bg.subtle"
            >
              <Stack gap="3">
                <HStack justify="space-between">
                  <Text fontWeight="medium">{t('section', { n: i + 1 })}</Text>
                  <HStack gap="1">
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={i === 0}
                      onClick={() => sections.move(i, i - 1)}
                      aria-label={t('moveUp', { n: i + 1 })}
                    >
                      ↑
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={i === sections.fields.length - 1}
                      onClick={() => sections.move(i, i + 1)}
                      aria-label={t('moveDown', { n: i + 1 })}
                    >
                      ↓
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      colorPalette="red"
                      onClick={() => sections.remove(i)}
                    >
                      {t('removeSection')}
                    </Button>
                  </HStack>
                </HStack>
                <LocalizedFields
                  name={`sections.${i}.heading`}
                  label={t(pageKey === 'FAQ' ? 'question' : 'heading')}
                  register={form.register}
                  errors={errors}
                />
                <LocalizedFields
                  name={`sections.${i}.body`}
                  label={t(pageKey === 'FAQ' ? 'answer' : 'body')}
                  register={form.register}
                  errors={errors}
                  multiline
                  required
                />
              </Stack>
            </Box>
          ))}
          <Box>
            <Button
              size="sm"
              variant="outline"
              disabled={sections.fields.length >= MAX_PAGE_SECTIONS}
              onClick={() =>
                sections.append({ heading: asLocalizedInput(), body: asLocalizedInput() })
              }
            >
              {t('addSection')}
            </Button>
          </Box>
        </Stack>
        <FormSwitch control={form.control} name="published" label={t('publishedLabel')} />
        {failure ? <FormAlert>{failure}</FormAlert> : null}
        <Box>
          <Button type="submit" rounded="full" px="6" loading={isSubmitting}>
            {t('save')}
          </Button>
        </Box>
      </Stack>
    </form>
  );
}
