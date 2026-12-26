'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Button, Stack, Table, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ContentDialog } from '@/components/admin/ContentDialog';
import { QueryState } from '@/components/admin/QueryState';
import { ContentInfoPagesDocument, type InfoPageKey } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { InfoPageEditor } from './InfoPageEditor';
import { INFO_PAGE_KEYS } from './info-pages';

/** The storefront's info pages: which are written and published. */
export function InfoPagesTab() {
  const t = useTranslations('content.pages');
  const text = useLocalized();
  const dateTime = useDateTime();
  const { data, error, refetch } = useQuery(ContentInfoPagesDocument);
  const pages = data?.contentInfoPages;
  const [editing, setEditing] = useState<InfoPageKey | null>(null);
  return (
    <Stack gap="4" pt="4">
      <Text fontSize="sm" color="fg.muted">
        {t('intro')}
      </Text>
      {!pages ? (
        <QueryState error={error} onRetry={() => void refetch()} />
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
                <Table.ColumnHeader>{t('page')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('titleColumn')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('updated')}</Table.ColumnHeader>
                <Table.ColumnHeader />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {INFO_PAGE_KEYS.map((key) => {
                const page = pages.find((p) => p.key === key);
                return (
                  <Table.Row key={key}>
                    <Table.Cell>
                      <Button
                        variant="plain"
                        p="0"
                        h="auto"
                        fontWeight="semibold"
                        textDecoration="underline"
                        textUnderlineOffset="3px"
                        onClick={() => setEditing(key)}
                      >
                        {t(`key.${key}`)}
                      </Button>
                    </Table.Cell>
                    <Table.Cell>{page ? text(page.title) : '—'}</Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={!page ? 'gray' : page.published ? 'green' : 'orange'}>
                        {!page ? t('notWritten') : page.published ? t('published') : t('draft')}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell fontSize="xs">{page ? dateTime(page.updatedAt) : '—'}</Table.Cell>
                    <Table.Cell textAlign="end">
                      <Button
                        size="xs"
                        variant="outline"
                        rounded="full"
                        onClick={() => setEditing(key)}
                        aria-label={`${t('edit')}: ${t(`key.${key}`)}`}
                      >
                        {t('edit')}
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      {editing ? (
        <ContentDialog
          open
          onClose={() => setEditing(null)}
          title={t(`key.${editing}`)}
          intro={t('editorIntro')}
          size="xl"
        >
          <InfoPageEditor pageKey={editing} onSaved={() => setEditing(null)} />
        </ContentDialog>
      ) : null}
    </Stack>
  );
}
