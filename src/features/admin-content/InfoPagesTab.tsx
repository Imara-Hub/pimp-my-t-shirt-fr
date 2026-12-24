'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Link, Stack, Table, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { QueryState } from '@/components/admin/QueryState';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { ContentInfoPagesDocument } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { INFO_PAGE_KEYS, pageSlug } from './info-pages';

/** The storefront's info pages: which are written and published. */
export function InfoPagesTab() {
  const t = useTranslations('content.pages');
  const text = useLocalized();
  const dateTime = useDateTime();
  const href = useAdminHref();
  const { data, error, refetch } = useQuery(ContentInfoPagesDocument);
  const pages = data?.contentInfoPages;
  return (
    <Stack gap="4" pt="4">
      <Text fontSize="sm" color="fg.muted">
        {t('intro')}
      </Text>
      {!pages ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('page')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('titleColumn')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('updated')}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {INFO_PAGE_KEYS.map((key) => {
                const page = pages.find((p) => p.key === key);
                return (
                  <Table.Row key={key}>
                    <Table.Cell>
                      <Link asChild fontWeight="medium" color="fg">
                        <NextLink href={href(`/storefront/pages/${pageSlug(key)}`)}>
                          {t(`key.${key}`)}
                        </NextLink>
                      </Link>
                    </Table.Cell>
                    <Table.Cell>{page ? text(page.title) : '—'}</Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={!page ? 'gray' : page.published ? 'green' : 'orange'}>
                        {!page ? t('notWritten') : page.published ? t('published') : t('draft')}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell fontSize="xs">{page ? dateTime(page.updatedAt) : '—'}</Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
    </Stack>
  );
}
