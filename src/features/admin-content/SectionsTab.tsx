'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Field,
  HStack,
  IconButton,
  Input,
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
import { Money } from '@/components/admin/Money';
import { QueryState } from '@/components/admin/QueryState';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { FormSwitch } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import {
  ContentHomeSectionsDocument,
  ContentProductChoicesDocument,
  CreateHomeSectionDocument,
  DeleteHomeSectionDocument,
  UpdateHomeSectionDocument,
  type HomeSectionFieldsFragment,
  type ProductStatus,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { asLocalizedInput, asInput } from '@/lib/form/zod';
import { useLocalized } from '@/lib/localized';
import { useDebounced } from '@/lib/use-debounced';
import { MAX_SECTION_PRODUCTS, moved, sectionSchema } from './content-forms';

const MAX_SECTIONS = 10;

interface Choice {
  id: string;
  name: { sw: string; en: string };
  status: ProductStatus;
  price: number;
}

/** Featured product sections of the home page, such as New or Best sellers. */
export function SectionsTab() {
  const t = useTranslations('content.sections');
  const text = useLocalized();
  const { data, error, refetch } = useQuery(ContentHomeSectionsDocument);
  const [dialog, setDialog] = useState<{ section?: HomeSectionFieldsFragment } | null>(null);
  const [deleting, setDeleting] = useState<HomeSectionFieldsFragment | null>(null);
  const list = data?.contentHomeSections;
  return (
    <Stack gap="4" pt="4">
      <HStack justify="space-between" align="start" gap="4">
        <Text fontSize="sm" color="fg.muted">
          {t('intro')}
        </Text>
        <Button
          size="sm"
          onClick={() => setDialog({})}
          disabled={(list?.length ?? 0) >= MAX_SECTIONS}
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
                <Table.ColumnHeader>{t('section')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('products')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('sortOrder')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                <Table.ColumnHeader />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {list.map((s) => {
                const hidden = s.chosenProducts.length - s.products.length;
                return (
                  <Table.Row key={s.id}>
                    <Table.Cell fontWeight="medium">{text(s.title)}</Table.Cell>
                    <Table.Cell>
                      <Text fontSize="sm">
                        {s.chosenProducts.map((p) => text(p.name)).join(', ')}
                      </Text>
                      {hidden > 0 ? (
                        <Text fontSize="xs" color="orange.fg">
                          {t('hiddenProducts', { count: hidden })}
                        </Text>
                      ) : null}
                    </Table.Cell>
                    <Table.Cell textAlign="end">{s.sortOrder}</Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={s.active && s.products.length ? 'green' : 'gray'}>
                        {!s.active
                          ? t('off')
                          : s.products.length
                            ? t('showing')
                            : t('nothingToShow')}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap">
                      <Button size="xs" variant="outline" onClick={() => setDialog({ section: s })}>
                        {t('edit')}
                      </Button>{' '}
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => setDeleting(s)}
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
      {dialog ? <SectionDialog section={dialog.section} onClose={() => setDialog(null)} /> : null}
      {deleting ? (
        <DeleteSectionDialog section={deleting} onClose={() => setDeleting(null)} />
      ) : null}
    </Stack>
  );
}

function SectionDialog({
  section,
  onClose,
}: {
  section?: HomeSectionFieldsFragment;
  onClose: () => void;
}) {
  const t = useTranslations('content.sections');
  const texts = useFormTexts();
  const schema = useMemo(() => sectionSchema(texts), [texts]);
  const [create] = useMutation(CreateHomeSectionDocument, {
    refetchQueries: [ContentHomeSectionsDocument],
  });
  const [update] = useMutation(UpdateHomeSectionDocument);
  // Names of the chosen products (the saved ones, then each one added here).
  const [known, setKnown] = useState<Choice[]>(() => [...(section?.chosenProducts ?? [])]);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: asLocalizedInput(section?.title),
      productIds: section?.chosenProducts.map((p) => p.id) ?? [],
      sortOrder: asInput(section?.sortOrder),
      active: section?.active ?? true,
    },
  });
  const { failure, onSubmit } = useApiForm(form, {
    success: section ? t('saved') : t('added'),
  });
  const submit = onSubmit(async (v) => {
    const input = {
      title: v.title,
      productIds: v.productIds,
      active: v.active,
      ...(v.sortOrder !== null ? { sortOrder: v.sortOrder } : {}),
    };
    if (section) await update({ variables: { id: section.id, input } });
    else await create({ variables: { input } });
    onClose();
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={section ? t('edit') : t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      size="xl"
    >
      <LocalizedFields
        name="title"
        label={t('titleField')}
        register={form.register}
        errors={errors}
        required
      />
      <Controller
        control={form.control}
        name="productIds"
        render={({ field, fieldState }) => (
          <ProductListEditor
            ids={field.value}
            onChange={field.onChange}
            known={known}
            onKnown={(p) => setKnown((k) => (k.some((x) => x.id === p.id) ? k : [...k, p]))}
            error={fieldState.error?.message}
          />
        )}
      />
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="4" alignItems="end">
        <FormField
          {...form.register('sortOrder')}
          label={t('sortOrder')}
          hint={t('sortOrderHint')}
          inputMode="numeric"
          error={errors.sortOrder?.message}
        />
        <Box pb="2">
          <FormSwitch control={form.control} name="active" label={t('activeLabel')} />
        </Box>
      </SimpleGrid>
    </FormDialog>
  );
}

/** The chosen products in display order: find and add, move up or down, remove. */
function ProductListEditor({
  ids,
  onChange,
  known,
  onKnown,
  error,
}: {
  ids: string[];
  onChange: (ids: string[]) => void;
  known: Choice[];
  onKnown: (p: Choice) => void;
  error?: string;
}) {
  const t = useTranslations('content.sections');
  const ts = useTranslations('enums.productStatus');
  const text = useLocalized();
  const [search, setSearch] = useState('');
  const settled = useDebounced(search.trim());
  const { data } = useQuery(ContentProductChoicesDocument, {
    variables: { search: settled || undefined },
    skip: !settled,
  });
  const found = (data?.catalogueProducts.edges ?? [])
    .map((e) => e.node)
    .filter((p) => p.status !== 'ARCHIVED' && !ids.includes(p.id));
  const full = ids.length >= MAX_SECTION_PRODUCTS;
  return (
    <Stack gap="3">
      <Field.Root invalid={Boolean(error)} required>
        <Field.Label>
          {t('products')}
          <Field.RequiredIndicator />
        </Field.Label>
        {ids.length === 0 ? (
          <Text fontSize="sm" color="fg.muted">
            {t('noProducts')}
          </Text>
        ) : (
          <Stack gap="1" w="full" as="ol">
            {ids.map((id, i) => {
              const p = known.find((k) => k.id === id);
              return (
                <HStack
                  as="li"
                  key={id}
                  justify="space-between"
                  borderWidth="1px"
                  rounded="md"
                  px="3"
                  py="1.5"
                >
                  <HStack gap="2">
                    <Text fontSize="sm" color="fg.muted" w="6">
                      {i + 1}.
                    </Text>
                    <Text fontSize="sm">{p ? text(p.name) : id}</Text>
                    {p && p.status !== 'PUBLISHED' ? (
                      <Badge colorPalette="orange">{t('notShown', { status: ts(p.status) })}</Badge>
                    ) : null}
                  </HStack>
                  <HStack gap="1">
                    <IconButton
                      size="xs"
                      variant="ghost"
                      aria-label={t('moveUp')}
                      disabled={i === 0}
                      onClick={() => onChange(moved(ids, i, -1))}
                    >
                      ↑
                    </IconButton>
                    <IconButton
                      size="xs"
                      variant="ghost"
                      aria-label={t('moveDown')}
                      disabled={i === ids.length - 1}
                      onClick={() => onChange(moved(ids, i, 1))}
                    >
                      ↓
                    </IconButton>
                    <Button
                      size="xs"
                      variant="ghost"
                      colorPalette="red"
                      onClick={() => onChange(ids.filter((x) => x !== id))}
                    >
                      {t('remove')}
                    </Button>
                  </HStack>
                </HStack>
              );
            })}
          </Stack>
        )}
        <Field.ErrorText>{error}</Field.ErrorText>
      </Field.Root>
      <Field.Root disabled={full}>
        <Field.Label>{t('findProduct')}</Field.Label>
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('findPlaceholder')}
        />
        <Field.HelperText>
          {full ? t('full', { max: MAX_SECTION_PRODUCTS }) : t('findHint')}
        </Field.HelperText>
      </Field.Root>
      {settled && !full ? (
        found.length === 0 ? (
          <Text fontSize="sm" color="fg.muted">
            {t('noneFound')}
          </Text>
        ) : (
          <Stack gap="1" as="ul" aria-label={t('results')}>
            {found.map((p) => (
              <HStack as="li" key={p.id} justify="space-between" px="3" py="1">
                <Text fontSize="sm">
                  {text(p.name)} · <Money amount={p.price} />
                  {p.status !== 'PUBLISHED' ? ` (${ts(p.status)})` : ''}
                </Text>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    onKnown(p);
                    onChange([...ids, p.id]);
                  }}
                >
                  {t('addProduct')}
                </Button>
              </HStack>
            ))}
          </Stack>
        )
      ) : null}
    </Stack>
  );
}

function DeleteSectionDialog({
  section,
  onClose,
}: {
  section: HomeSectionFieldsFragment;
  onClose: () => void;
}) {
  const t = useTranslations('content.sections');
  const text = useLocalized();
  const [remove] = useMutation(DeleteHomeSectionDocument, {
    refetchQueries: [ContentHomeSectionsDocument],
  });
  return (
    <ConfirmDialog
      title={t('deleteTitle')}
      message={t('deleteConfirm', { title: text(section.title) })}
      confirmLabel={t('delete')}
      success={t('deleted')}
      run={() => remove({ variables: { id: section.id } })}
      onClose={onClose}
    />
  );
}
