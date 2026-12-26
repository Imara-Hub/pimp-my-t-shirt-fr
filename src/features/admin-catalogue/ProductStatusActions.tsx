'use client';

import { useMutation } from '@apollo/client/react';
import { Button, HStack, Stack } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { FormAlert } from '@/components/FormAlert';
import { SetProductStatusDocument, type ProductStatus } from '@/graphql/generated/graphql';
import { useApiAction } from '@/lib/form/use-api-form';
import { PRODUCT_STATUS_NEXT, statusAction } from './product-status';
import { useWithCost } from '@/features/admin-shell/use-with-cost';

/** Only the status changes the API allows. Publishing needs a category, a variant and a photo. */
export function ProductStatusActions({ id, status }: { id: string; status: ProductStatus }) {
  const t = useTranslations('catalogue.statusActions');
  const withCost = useWithCost();
  const [setStatus] = useMutation(SetProductStatusDocument);
  const action = useApiAction();
  return (
    <Stack gap="2" align="end">
      <HStack gap="2">
        {PRODUCT_STATUS_NEXT[status].map((to) => {
          const name = statusAction(status, to);
          return (
            <Button
              key={to}
              size="sm"
              rounded="full"
              variant={to === 'PUBLISHED' ? 'solid' : 'outline'}
              loading={action.pending}
              onClick={() =>
                void action.run(
                  () => setStatus({ variables: { id, status: to, withCost } }),
                  t(`${name}Done`),
                )
              }
            >
              {t(name)}
            </Button>
          );
        })}
      </HStack>
      {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
    </Stack>
  );
}
