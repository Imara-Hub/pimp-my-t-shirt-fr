'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  HStack,
  Image,
  Input,
  Link,
  Stack,
  Table,
  VisuallyHidden,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EmptyText } from '@/components/admin/EmptyText';
import { LoadMore } from '@/components/admin/LoadMore';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FilterSelect } from '@/components/form/fields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useCan } from '@/features/admin-shell/use-staff';
import { CatalogueProductsDocument, type ProductStatus } from '@/graphql/generated/graphql';
import { useLocalized } from '@/lib/localized';
import { useDebounced } from '@/lib/use-debounced';
import { ProductStatusBadge } from './ProductStatusBadge';
import { PRODUCT_STATUS_NEXT } from './product-status';
import { useCategoryOptions } from './use-categories';

const STATUSES = Object.keys(PRODUCT_STATUS_NEXT) as ProductStatus[];

/** Every product in any status, newest first, with search and filters. */
export function ProductList() {
  const t = useTranslations('catalogue');
  const tu = useTranslations('ui');
  const ts = useTranslations('enums.productStatus');
  const href = useAdminHref();
  const can = useCan();
  const text = useLocalized();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const categories = useCategoryOptions();
  const query = useDebounced(search.trim());
  const { data, error, refetch, fetchMore } = useQuery(CatalogueProductsDocument, {
    variables: {
      first: 20,
      search: query || undefined,
      status: (status || undefined) as ProductStatus | undefined,
      categoryId: categoryId || undefined,
    },
  });
  const list = data?.catalogueProducts;

  return (
    <Stack gap="4">
      <PageHeader
        title={t('title')}
        actions={
          can('catalogue.edit') ? (
            <Button asChild size="sm">
              <NextLink href={href('/catalogue/new')}>{t('newProduct')}</NextLink>
            </Button>
          ) : null
        }
      />
      <HStack gap="3" wrap="wrap">
        <Input
          size="sm"
          maxW="xs"
          type="search"
          placeholder={t('searchPlaceholder')}
          aria-label={tu('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <FilterSelect
          label={t('status')}
          allLabel={t('allStatuses')}
          value={status}
          onChange={setStatus}
          options={STATUSES.map((s) => ({ value: s, label: ts(s) }))}
        />
        <FilterSelect
          label={t('category')}
          allLabel={t('allCategories')}
          value={categoryId}
          onChange={setCategoryId}
          options={categories.options}
        />
      </HStack>
      {!list ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : list.edges.length === 0 ? (
        <EmptyText>{query || status || categoryId ? t('noMatch') : t('empty')}</EmptyText>
      ) : (
        <Box>
          <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader w="16">
                    <VisuallyHidden>{t('photo')}</VisuallyHidden>
                  </Table.ColumnHeader>
                  <Table.ColumnHeader>{t('product')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('category')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('price')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('stock')}</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {list.edges.map(({ node: p }) => {
                  const photo = p.colours.find((c) => c.photos[0])?.photos[0];
                  const active = p.variants.filter((v) => v.active);
                  const low = active.some((v) => v.lowStock);
                  return (
                    <Table.Row key={p.id}>
                      <Table.Cell>
                        {photo ? (
                          <Image
                            src={photo.thumbnailUrl}
                            alt=""
                            boxSize="10"
                            rounded="sm"
                            objectFit="cover"
                          />
                        ) : (
                          <Box boxSize="10" rounded="sm" bg="bg.muted" />
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <Link asChild fontWeight="medium">
                          <NextLink href={href(`/catalogue/${p.id}`)}>{text(p.name)}</NextLink>
                        </Link>
                      </Table.Cell>
                      <Table.Cell>{text(p.category.name)}</Table.Cell>
                      <Table.Cell>
                        <ProductStatusBadge status={p.status} />
                      </Table.Cell>
                      <Table.Cell textAlign="end">
                        {p.priceRange && p.priceRange.min !== p.priceRange.max ? (
                          <>
                            <Money amount={p.priceRange.min} /> –{' '}
                            <Money amount={p.priceRange.max} />
                          </>
                        ) : (
                          <Money amount={p.priceRange?.min ?? p.price} />
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <HStack gap="2">
                          <span>{t('variantCount', { count: active.length })}</span>
                          {low ? <Badge colorPalette="red">{t('lowStock')}</Badge> : null}
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
          <LoadMore
            pageInfo={list.pageInfo}
            onMore={(after) => fetchMore({ variables: { after } })}
          />
        </Box>
      )}
    </Stack>
  );
}
