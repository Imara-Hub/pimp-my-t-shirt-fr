'use client';

import { useMutation } from '@apollo/client/react';
import { Button, Link, List, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ContentDialog } from '@/components/admin/ContentDialog';
import { FormAlert } from '@/components/FormAlert';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import {
  PublishReadyProductsDocument,
  type PublishReadyProductsMutation,
} from '@/graphql/generated/graphql';
import { useApiAction } from '@/lib/form/use-api-form';
import { useLocalized } from '@/lib/localized';

type Result = PublishReadyProductsMutation['publishReadyProducts'];

/** What a draft can lack, as the API names it. */
const MISSING = ['activeCategory', 'activeVariant', 'photo', 'posOnSale'] as const;
type Missing = (typeof MISSING)[number];
const isMissing = (m: string): m is Missing => (MISSING as readonly string[]).includes(m);

/**
 * "Publish all ready": publishes every draft that has a category, a size on sale and a photo (and is on
 * sale in the POS), then shows how many went live and what each draft left still needs.
 */
export function PublishReadyButton() {
  const t = useTranslations('catalogue.publishReady');
  const text = useLocalized();
  const href = useAdminHref();
  const action = useApiAction();
  const [result, setResult] = useState<Result | null>(null);
  const [publish] = useMutation(PublishReadyProductsDocument, {
    refetchQueries: 'active',
  });

  const run = () =>
    void action.run(async () => {
      const { data } = await publish();
      if (data) setResult(data.publishReadyProducts);
    });

  return (
    <>
      <Button rounded="full" variant="outline" px="5" loading={action.pending} onClick={run}>
        {t('button')}
      </Button>
      {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
      {result ? (
        <ContentDialog open onClose={() => setResult(null)} title={t('title')} size="md">
          <Stack gap="4">
            <Text fontWeight="semibold">{t('published', { count: result.published })}</Text>
            {result.skipped.length > 0 ? (
              <Stack gap="2">
                <Text color="fg.muted">{t('skipped', { count: result.skipped.length })}</Text>
                <List.Root gap="2" ps="5">
                  {result.skipped.map(({ product, missing }) => (
                    <List.Item key={product.id}>
                      <Link asChild fontWeight="semibold">
                        <NextLink href={href(`/catalogue/${product.id}`)}>
                          {text(product.name)}
                        </NextLink>
                      </Link>
                      <Text fontSize="sm" color="fg.muted">
                        {missing.map((m) => (isMissing(m) ? t(`missing.${m}`) : m)).join(' · ')}
                      </Text>
                    </List.Item>
                  ))}
                </List.Root>
              </Stack>
            ) : null}
          </Stack>
        </ContentDialog>
      ) : null}
    </>
  );
}
