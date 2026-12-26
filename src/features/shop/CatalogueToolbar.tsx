'use client';

import { Button, CloseButton, Drawer, HStack, NativeSelect, Portal } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ProductSort } from '@/graphql/generated/graphql';
import {
  activeFilterCount,
  catalogueSearch,
  SORTS,
  type CatalogueParams,
} from './catalogue-params';
import { CatalogueFilters } from './CatalogueFilters';
import { FilterIcon } from './Icons';

/**
 * Above a product list: the filters button (phones and tablets) and the sort order. The phone panel
 * stays open while the buyer ticks (each tick updates the list behind it) until "Show results".
 */
export function CatalogueToolbar({
  params,
  basePath,
}: {
  params: CatalogueParams;
  basePath: string;
}) {
  const t = useTranslations('shop.catalogue');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(params);
  const sort = (value: ProductSort) =>
    router.push(`${basePath}${catalogueSearch({ ...params, sort: value })}`, { scroll: false });

  return (
    <HStack justify="space-between" gap="3">
      <Drawer.Root open={open} onOpenChange={(e) => setOpen(e.open)} placement="start">
        <Drawer.Trigger asChild>
          <Button variant="outline" size="sm" rounded="full" px="4" hideFrom="lg">
            <FilterIcon />
            {count > 0 ? t('filtersCount', { count }) : t('filters')}
          </Button>
        </Drawer.Trigger>
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content maxW="sm">
              <Drawer.Header>
                <Drawer.Title>{t('filters')}</Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>
                <CatalogueFilters
                  key={catalogueSearch(params)}
                  params={params}
                  basePath={basePath}
                  idPrefix="panel"
                />
              </Drawer.Body>
              <Drawer.Footer>
                <Button width="full" rounded="full" onClick={() => setOpen(false)}>
                  {t('showResults')}
                </Button>
              </Drawer.Footer>
              <Drawer.CloseTrigger asChild>
                <CloseButton size="sm" aria-label={t('closeFilters')} />
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
      <HStack gap="2" ms="auto">
        <NativeSelect.Root size="sm" width="auto">
          <NativeSelect.Field
            aria-label={t('sort')}
            rounded="full"
            ps="4"
            fontWeight="medium"
            value={params.sort}
            onChange={(e) => sort(e.target.value as ProductSort)}
          >
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {t(`sortOptions.${s}`)}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </HStack>
    </HStack>
  );
}
