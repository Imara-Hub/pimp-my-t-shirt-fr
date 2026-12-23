'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Box, Button, SimpleGrid, Table } from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { EmptyText } from '@/components/admin/EmptyText';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FormField } from '@/components/FormField';
import { FormDialog } from '@/components/form/FormDialog';
import { SwitchField } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  CatalogueCategoriesDocument,
  CreateCategoryDocument,
  UpdateCategoryDocument,
  type CategoryFieldsFragment,
} from '@/graphql/generated/graphql';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts, type FormTexts } from '@/lib/form/texts';
import { asInput, zLocalized, zOptionalWhole } from '@/lib/form/zod';
import { useLocalized } from '@/lib/localized';

const categorySchema = (t: FormTexts) =>
  z.object({
    name: zLocalized(t, 60),
    slug: z.string().trim().toLowerCase().max(80, t.tooLong),
    sortOrder: zOptionalWhole(t, { max: 10_000 }),
    active: z.boolean(),
  });

/** Categories in order. Inactive ones (and their products) are hidden from the shop. */
export function CategoriesPage() {
  const t = useTranslations('catalogue.categories');
  const can = useCan();
  const text = useLocalized();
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
          editable ? (
            <Button size="sm" onClick={() => setDialog({})}>
              {t('add')}
            </Button>
          ) : null
        }
      />
      {!list ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : list.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('name')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('slug')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('sortOrder')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                {editable ? <Table.ColumnHeader /> : null}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {list.map((c) => (
                <Table.Row key={c.id}>
                  <Table.Cell fontWeight="medium">{text(c.name)}</Table.Cell>
                  <Table.Cell fontFamily="mono" fontSize="xs">
                    {c.slug}
                  </Table.Cell>
                  <Table.Cell textAlign="end">{c.sortOrder}</Table.Cell>
                  <Table.Cell>
                    <Badge colorPalette={c.active ? 'green' : 'gray'}>
                      {c.active ? t('active') : t('inactive')}
                    </Badge>
                  </Table.Cell>
                  {editable ? (
                    <Table.Cell textAlign="end">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => setDialog({ category: c })}
                      >
                        {t('edit')}
                      </Button>
                    </Table.Cell>
                  ) : null}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      {dialog ? (
        <CategoryDialog category={dialog.category} onClose={() => setDialog(null)} />
      ) : null}
    </>
  );
}

function CategoryDialog({
  category,
  onClose,
}: {
  category?: CategoryFieldsFragment;
  onClose: () => void;
}) {
  const t = useTranslations('catalogue.categories');
  const texts = useFormTexts();
  const schema = useMemo(() => categorySchema(texts), [texts]);
  const [create] = useMutation(CreateCategoryDocument, {
    refetchQueries: [CatalogueCategoriesDocument],
  });
  const [update] = useMutation(UpdateCategoryDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: { sw: category?.name.sw ?? '', en: category?.name.en ?? '' },
      slug: category?.slug ?? '',
      sortOrder: asInput(category?.sortOrder),
      active: category?.active ?? true,
    },
  });
  const { failure, onSubmit } = useApiForm(form, {
    codeFields: { SLUG_TAKEN: 'slug' },
    success: category ? t('saved') : t('added'),
  });
  const submit = onSubmit(async (v) => {
    const common = {
      name: v.name,
      ...(v.slug && v.slug !== category?.slug ? { slug: v.slug } : {}),
      ...(v.sortOrder !== null ? { sortOrder: v.sortOrder } : {}),
    };
    if (category)
      await update({ variables: { id: category.id, input: { ...common, active: v.active } } });
    else await create({ variables: { input: common } });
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
      <LocalizedFields
        name="name"
        label={t('name')}
        register={form.register}
        errors={errors}
        required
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
      {category ? (
        <Box>
          <Controller
            control={form.control}
            name="active"
            render={({ field }) => (
              <SwitchField
                label={t('activeLabel')}
                checked={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Box>
      ) : null}
    </FormDialog>
  );
}
