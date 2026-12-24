'use client';

import { Stack, Tabs } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/admin/PageHeader';
import { BannersTab } from './BannersTab';
import { InfoPagesTab } from './InfoPagesTab';
import { SectionsTab } from './SectionsTab';

/** What the storefront shows that is not a product: banners, featured sections, info pages. */
export function StorefrontPage() {
  const t = useTranslations('content');
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <Tabs.Root defaultValue="banners" variant="line" lazyMount>
        <Tabs.List>
          <Tabs.Trigger value="banners">{t('tabs.banners')}</Tabs.Trigger>
          <Tabs.Trigger value="sections">{t('tabs.sections')}</Tabs.Trigger>
          <Tabs.Trigger value="pages">{t('tabs.pages')}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="banners">
          <BannersTab />
        </Tabs.Content>
        <Tabs.Content value="sections">
          <SectionsTab />
        </Tabs.Content>
        <Tabs.Content value="pages">
          <InfoPagesTab />
        </Tabs.Content>
      </Tabs.Root>
    </Stack>
  );
}
