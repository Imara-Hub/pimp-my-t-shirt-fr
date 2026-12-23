'use client';

import { useQuery } from '@apollo/client/react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import type { Option } from '@/components/form/fields';
import { CatalogueCategoriesDocument } from '@/graphql/generated/graphql';
import { useLocalized } from '@/lib/localized';

/** Every category (inactive ones marked) as select options. */
export function useCategoryOptions(): { options: Option[]; loading: boolean; error?: unknown } {
  const { data, loading, error } = useQuery(CatalogueCategoriesDocument);
  const text = useLocalized();
  const t = useTranslations('catalogue');
  const options = useMemo(
    () =>
      (data?.catalogueCategories ?? []).map((c) => ({
        value: c.id,
        label: c.active ? text(c.name) : `${text(c.name)} (${t('inactive')})`,
      })),
    [data, text, t],
  );
  return { options, loading, error };
}
