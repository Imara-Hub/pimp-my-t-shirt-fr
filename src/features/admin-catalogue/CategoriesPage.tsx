'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import {
  AspectRatio,
  Badge,
  Box,
  Button,
  Heading,
  Image,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { EmptyText } from '@/components/admin/EmptyText';
import { ImageChooser } from '@/components/admin/ImageChooser';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useCan } from '@/features/admin-shell/use-staff';
import { usePosConnected } from '@/features/admin-pos/use-pos-status';
import { LockedValue } from '@/components/admin/LockedValue';
import { applyImageChange, type ImageChange } from '@/features/admin-uploads/image-change';
import {
  CatalogueCategoriesDocument,
  CreateCategoryDocument,
  UpdateCategoryDocument,
  type CategoryFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts, type FormTexts } from '@/lib/form/texts';
import {
  asLocalizedInput,
  asInput,
  zLocalized,
  zOptionalLocalized,
  zOptionalWhole,
} from '@/lib/form/zod';
import { useLocalized } from '@/lib/localized';

const categorySchema = (t: FormTexts) =>
  z.object({
    name: zLocalized(t, 60),
    slug: z.string().trim().toLowerCase().max(80, t.tooLong),
    sortOrder: zOptionalWhole(t, { max: 10_000 }),
    active: z.boolean(),
    description: zOptionalLocalized(t, 300),
    image: z.custom<ImageChange>(),
  });

/** Categories in order. Inactive ones (and their products) are hidden from the shop. */
export function CategoriesPage() {
  const t = useTranslations('catalogue.categories');
  const tp = useTranslations('pos');
  const can = useCan();
  const text = useLocalized();
  const posConnected = usePosConnected();
  const { data, error, refetch } = useQuery(CatalogueCategoriesDocument);
  const [dialog, setDialog] = useState<{ category?: CategoryFieldsFragment } | null>(null);
  const editable = can('catalogue.edit');
  const list = data?.catalogueCategories;
  return (
    <>
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          editable && !posConnected ? (
            <Button
              rounded="full"
              px="5"
              bg="#ffc53d"
              color="gray.900"
              _hover={{ bg: '#ffd36b' }}
              onClick={() => setDialog({})}
            >
              + {t('add')}
            </Button>
          ) : null
        }
      />
      {posConnected ? (
        <Text fontSize="sm" color="fg.muted" mb="4">
          {tp('categoriesFromPos')}
        </Text>
      ) : null}
      {!list ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : list.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3, xl: 4 }} gap="5">
          {list.map((c) => (
            <Stack
              key={c.id}
              gap="0"
              bg="bg"
              rounded="2xl"
              borderWidth="1px"
              borderColor="border.muted"
              shadow="xs"
              overflow="hidden"
              opacity={c.active ? 1 : 0.75}
            >
              <Box position="relative">
                <AspectRatio ratio={16 / 10} bg="gray.100">
                  {c.imageThumbnailUrl ? (
                    <Image src={c.imageThumbnailUrl} alt="" objectFit="cover" />
                  ) : (
                    <Box display="grid" placeItems="center" color="fg.subtle" fontSize="xs">
                      {t('noImage')}
                    </Box>
                  )}
                </AspectRatio>
                <Badge
                  position="absolute"
                  top="3"
                  insetStart="3"
                  rounded="full"
                  px="2.5"
                  gap="1.5"
                  shadow="xs"
                  colorPalette={c.active ? 'green' : 'gray'}
                >
                  <Box boxSize="1.5" rounded="full" bg={c.active ? 'green.solid' : 'gray.solid'} />
                  {c.active ? t('active') : t('inactive')}
                </Badge>
                {c.fromPos ? (
                  <Badge
                    position="absolute"
                    bottom="3"
                    insetStart="3"
                    rounded="full"
                    px="2.5"
                    shadow="xs"
                    colorPalette="purple"
                  >
                    {tp('badge')}
                  </Badge>
                ) : null}
                <Box
                  position="absolute"
                  top="3"
                  insetEnd="3"
                  px="2"
                  py="0.5"
                  rounded="full"
                  bg="blackAlpha.700"
                  color="white"
                  fontSize="2xs"
                  fontWeight="bold"
                  title={t('sortOrder')}
                >
                  #{c.sortOrder}
                </Box>
              </Box>
              <Stack gap="1.5" p="4" flex="1">
                <Heading as="h3" fontSize="md" fontWeight="bold">
                  {text(c.name)}
                </Heading>
                {c.description ? (
                  <Text fontSize="sm" color="fg.muted" lineClamp={2}>
                    {text(c.description)}
                  </Text>
                ) : null}
                {posConnected && !c.fromPos ? (
                  // Made here, not in the POS: on only while printed designs on sale are in it.
                  <Text fontSize="xs" color="orange.fg" data-testid="not-in-pos">
                    {tp('notInPos')}
                  </Text>
                ) : null}
                <Text fontSize="xs" color="fg.subtle" fontFamily="mono" mt="auto" pt="1">
                  /{c.slug}
                </Text>
              </Stack>
              {editable ? (
                <Box px="4" pb="4">
                  <Button
                    size="sm"
                    variant="outline"
                    rounded="full"
                    w="full"
                    onClick={() => setDialog({ category: c })}
                    aria-label={`${t('edit')}: ${text(c.name)}`}
                  >
                    {t('edit')}
                  </Button>
                </Box>
              ) : null}
            </Stack>
          ))}
        </SimpleGrid>
      )}
      {dialog ? (
        <CategoryDialog category={dialog.category} onClose={() => setDialog(null)} />
      ) : null}
    </>
  );
}

/** Add or edit a category (also opened from the new-product window, which then picks it). */
export function CategoryDialog({
  category,
  onClose,
  onCreated,
}: {
  category?: CategoryFieldsFragment;
  onClose: () => void;
  /** A new category was saved (the category list is already up to date). */
  onCreated?: (id: string) => void;
}) {
  const t = useTranslations('catalogue.categories');
  const tp = useTranslations('pos');
  const text = useLocalized();
  // A POS category's name and on/off switch are the POS's: shown, not edited.
  const fromPos = category?.fromPos ?? false;
  const texts = useFormTexts();
  const schema = useMemo(() => categorySchema(texts), [texts]);
  const [create] = useMutation(CreateCategoryDocument, {
    refetchQueries: [CatalogueCategoriesDocument],
    // The new category must be in the list before a product form can choose it.
    awaitRefetchQueries: true,
  });
  const [update] = useMutation(UpdateCategoryDocument);
  const client = useApolloClient();
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: asLocalizedInput(category?.name),
      slug: category?.slug ?? '',
      sortOrder: asInput(category?.sortOrder),
      active: category?.active ?? true,
      description: asLocalizedInput(category?.description),
      image: undefined,
    },
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { SLUG_TAKEN: 'slug', UPLOAD_NOT_USABLE: 'image' },
    success: category ? t('saved') : t('added'),
  });
  const submit = onSubmit(async (v) => {
    // The file is uploaded only now, when the category is saved.
    const imageUploadId = await applyImageChange(client, v.image, 'CATEGORY_IMAGE');
    const common = {
      ...(v.description || category?.description ? { description: v.description } : {}),
      ...(imageUploadId !== undefined ? { imageUploadId } : {}),
      ...(v.slug && v.slug !== category?.slug ? { slug: v.slug } : {}),
      ...(v.sortOrder !== null ? { sortOrder: v.sortOrder } : {}),
    };
    if (category)
      await update({
        variables: {
          id: category.id,
          input: fromPos ? common : { ...common, name: v.name, active: v.active },
        },
      });
    else {
      const { data } = await create({ variables: { input: { ...common, name: v.name } } });
      if (data) onCreated?.(data.createCategory.id);
    }
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={category ? t('edit') : t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="lg"
    >
      {fromPos && category ? (
        <LockedValue label={t('name')} hint={tp('categoryNameFromPos')}>
          {text(category.name)}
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
      <Controller
        control={form.control}
        name="image"
        render={({ field, fieldState }) => (
          <ImageChooser
            label={t('image')}
            hint={t('imageHint')}
            currentUrl={category?.imageThumbnailUrl}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
        <FormField
          {...form.register('slug')}
          label={t('slug')}
          hint={t('slugHint')}
          error={errors.slug?.message}
        />
        <FormField
          {...form.register('sortOrder')}
          label={t('sortOrder')}
          hint={t('sortOrderHint')}
          inputMode="numeric"
          error={errors.sortOrder?.message}
        />
      </SimpleGrid>
      {category && fromPos ? (
        <LockedValue label={t('activeLabel')} hint={tp('categoryNameFromPos')}>
          {category.active ? t('active') : t('inactive')}
        </LockedValue>
      ) : category ? (
        <Box>
          <FormSwitch control={form.control} name="active" label={t('activeLabel')} />
        </Box>
      ) : null}
    </FormDialog>
  );
}
