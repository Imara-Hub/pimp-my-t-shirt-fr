'use client';

import { useQuery } from '@apollo/client/react';
import { Button, DataList, HStack, Link, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ColourSwatch } from '@/components/admin/ColourSwatch';
import { EmptyText } from '@/components/admin/EmptyText';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { Section } from '@/components/admin/Section';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useCan } from '@/features/admin-shell/use-staff';
import { CatalogueProductDocument, type ProductFieldsFragment } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { AddVariantsDialog } from './AddVariantsDialog';
import { ColourDialog } from './ColourDialog';
import { ColourPhotos } from './ColourPhotos';
import { ProductForm } from './ProductForm';
import { ProductStatusActions } from './ProductStatusActions';
import { ProductStatusBadge } from './ProductStatusBadge';
import { useWithCost } from './use-with-cost';
import { VariantsTable } from './VariantsTable';

/** One product: details, status, colours with photos, sizes with prices and stock. */
export function ProductPage({ id }: { id: string }) {
  const t = useTranslations('catalogue');
  const href = useAdminHref();
  const can = useCan();
  const withCost = useWithCost();
  const text = useLocalized();
  const { data, error, refetch } = useQuery(CatalogueProductDocument, {
    variables: { id, withCost },
  });
  const product = data?.catalogueProduct;
  const back = { href: href('/catalogue'), label: t('title') };
  if (!product) {
    return (
      <>
        <PageHeader title={t('product')} back={back} />
        <QueryState error={error} onRetry={() => void refetch()} />
      </>
    );
  }
  const editable = can('catalogue.edit');
  return (
    <Stack gap="6">
      <PageHeader
        title={text(product.name)}
        back={back}
        badge={<ProductStatusBadge status={product.status} />}
        actions={editable ? <ProductStatusActions id={product.id} status={product.status} /> : null}
        intro={product.status === 'DRAFT' ? t('draftIntro') : undefined}
      />
      <Section title={t('details')}>
        {editable ? <ProductForm product={product} /> : <ProductSummary product={product} />}
      </Section>
      <ColoursSection product={product} editable={editable} />
      <SizesSection product={product} editable={editable} />
      {can('stock.manage') ? (
        <Link asChild alignSelf="start" fontSize="sm">
          <NextLink href={href(`/stock?product=${product.id}`)}>{t('stockHistory')}</NextLink>
        </Link>
      ) : null}
    </Stack>
  );
}

function ProductSummary({ product }: { product: ProductFieldsFragment }) {
  const t = useTranslations('catalogue');
  const text = useLocalized();
  const when = useDateTime();
  const withCost = useWithCost();
  const rows: [string, React.ReactNode][] = [
    [t('name'), text(product.name)],
    [t('description'), text(product.description) || '—'],
    [t('category'), text(product.category.name)],
    [t('slug'), product.slug],
    [t('price'), <Money key="p" amount={product.price} />],
    [t('compareAtPrice'), <Money key="c" amount={product.compareAtPrice} />],
    ...(withCost
      ? ([[t('cost'), <Money key="k" amount={product.cost} />]] as [string, React.ReactNode][])
      : []),
    [t('publishedAt'), when(product.publishedAt) || '—'],
  ];
  return (
    <DataList.Root orientation="horizontal">
      {rows.map(([label, value]) => (
        <DataList.Item key={label}>
          <DataList.ItemLabel>{label}</DataList.ItemLabel>
          <DataList.ItemValue>{value}</DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  );
}

function ColoursSection({
  product,
  editable,
}: {
  product: ProductFieldsFragment;
  editable: boolean;
}) {
  const t = useTranslations('catalogue.colours');
  const tf = useTranslations('enums.colourFamily');
  const text = useLocalized();
  const [dialog, setDialog] = useState<{ colourId?: string } | null>(null);
  const editing = product.colours.find((c) => c.id === dialog?.colourId);
  return (
    <Section
      title={t('title')}
      actions={
        editable ? (
          <Button size="sm" variant="outline" onClick={() => setDialog({})}>
            {t('add')}
          </Button>
        ) : null
      }
    >
      {product.colours.length === 0 ? (
        <EmptyText>{t('none')}</EmptyText>
      ) : (
        <Stack gap="6">
          {product.colours.map((colour) => (
            <Stack
              key={colour.id}
              gap="3"
              borderBottomWidth="1px"
              pb="4"
              _last={{ borderBottomWidth: 0, pb: 0 }}
            >
              <HStack gap="3" wrap="wrap">
                <ColourSwatch hex={colour.hex} size="6" />
                <Text fontWeight="semibold">{text(colour.name)}</Text>
                <Text color="fg.muted" fontSize="sm">
                  {tf(colour.family)} · {colour.hex}
                </Text>
                {editable ? (
                  <Button
                    size="xs"
                    variant="ghost"
                    ms="auto"
                    onClick={() => setDialog({ colourId: colour.id })}
                  >
                    {t('edit')}
                  </Button>
                ) : null}
              </HStack>
              <ColourPhotos productId={product.id} colour={colour} editable={editable} />
            </Stack>
          ))}
        </Stack>
      )}
      {dialog ? (
        <ColourDialog
          productId={product.id}
          colour={editing}
          open
          onClose={() => setDialog(null)}
        />
      ) : null}
    </Section>
  );
}

function SizesSection({
  product,
  editable,
}: {
  product: ProductFieldsFragment;
  editable: boolean;
}) {
  const t = useTranslations('catalogue.variants');
  const [adding, setAdding] = useState(false);
  return (
    <Section
      title={t('title')}
      actions={
        editable ? (
          <Button
            size="sm"
            variant="outline"
            disabled={product.colours.length === 0}
            onClick={() => setAdding(true)}
          >
            {t('add')}
          </Button>
        ) : null
      }
    >
      {editable && product.colours.length === 0 ? (
        <EmptyText>{t('needColour')}</EmptyText>
      ) : (
        <VariantsTable product={product} />
      )}
      {adding ? (
        <AddVariantsDialog product={product} open onClose={() => setAdding(false)} />
      ) : null}
    </Section>
  );
}
