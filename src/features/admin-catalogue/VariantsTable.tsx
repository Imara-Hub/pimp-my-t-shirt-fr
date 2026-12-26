'use client';

import { useMutation } from '@apollo/client/react';
import { Badge, Button, HStack, Link, Stack, Table, Text, VisuallyHidden } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ColourSwatch } from '@/components/admin/ColourSwatch';
import { EmptyText } from '@/components/admin/EmptyText';
import { Money } from '@/components/admin/Money';
import { FormAlert } from '@/components/FormAlert';
import { SwitchField } from '@/components/form/fields';
import { StockDialog } from '@/features/admin-stock/StockDialog';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  SetVariantActiveDocument,
  type ProductFieldsFragment,
  type VariantFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { useApiAction } from '@/lib/form/use-api-form';
import { useLocalized } from '@/lib/localized';
import { SIZES, sizeLabel } from '@/lib/sizes';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import { stockFromPos } from '@/features/admin-pos/pos-rules';
import { VariantDialog } from './VariantDialog';

const bySize = (a: VariantFieldsFragment, b: VariantFieldsFragment) =>
  SIZES.indexOf(a.size) - SIZES.indexOf(b.size);

/** Sizes by colour, with prices and stock. Managers edit, change stock and switch sizes off. */
export function VariantsTable({ product }: { product: ProductFieldsFragment }) {
  const t = useTranslations('catalogue.variants');
  const ts = useTranslations('stock');
  const tp = useTranslations('pos');
  const can = useCan();
  const withCost = useWithCost();
  const text = useLocalized();
  const href = useAdminHref();
  const [editing, setEditing] = useState<VariantFieldsFragment | null>(null);
  const [stocking, setStocking] = useState<VariantFieldsFragment | null>(null);
  const [setActive] = useMutation(SetVariantActiveDocument);
  const action = useApiAction();
  const editable = can('catalogue.edit');
  const stockable = can('stock.manage');

  if (product.variants.length === 0) return <EmptyText>{t('none')}</EmptyText>;
  return (
    <Stack gap="6">
      {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
      {product.colours.map((colour) => {
        const rows = product.variants.filter((v) => v.colourId === colour.id).sort(bySize);
        if (rows.length === 0) return null;
        return (
          <Stack key={colour.id} gap="2">
            <HStack gap="2">
              <ColourSwatch hex={colour.hex} />
              <Text fontWeight="semibold">{text(colour.name)}</Text>
            </HStack>
            <Table.ScrollArea borderWidth="1px" rounded="md">
              <Table.Root size="sm">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>{t('size')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('sku')}</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">{t('price')}</Table.ColumnHeader>
                    {withCost ? (
                      <Table.ColumnHeader textAlign="end">{t('cost')}</Table.ColumnHeader>
                    ) : null}
                    <Table.ColumnHeader textAlign="end">{ts('onHand')}</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">{ts('reserved')}</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">{ts('available')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('onSale')}</Table.ColumnHeader>
                    {editable || stockable ? (
                      <Table.ColumnHeader>{t('actions')}</Table.ColumnHeader>
                    ) : null}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {rows.map((v) => (
                    <Table.Row key={v.id} opacity={v.active ? 1 : 0.6}>
                      <Table.Cell fontWeight="medium">{sizeLabel(v.size)}</Table.Cell>
                      <Table.Cell fontFamily="mono" fontSize="xs">
                        {v.sku}
                      </Table.Cell>
                      <Table.Cell textAlign="end">
                        <Money amount={v.price} />
                        {v.compareAtPrice ? (
                          <Text fontSize="xs" color="fg.muted" textDecoration="line-through">
                            <Money amount={v.compareAtPrice} />
                          </Text>
                        ) : null}
                      </Table.Cell>
                      {withCost ? (
                        <Table.Cell textAlign="end">
                          <Money amount={v.cost} />
                        </Table.Cell>
                      ) : null}
                      <Table.Cell textAlign="end">{formatCount(v.onHand)}</Table.Cell>
                      <Table.Cell textAlign="end">{formatCount(v.reserved)}</Table.Cell>
                      <Table.Cell textAlign="end">
                        <HStack justify="end" gap="2">
                          {v.lowStock && v.active ? (
                            <Badge colorPalette="red">{t('low')}</Badge>
                          ) : null}
                          <span>{formatCount(v.available)}</span>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell>
                        {editable ? (
                          <SwitchField
                            label={
                              <VisuallyHidden>{t('onSaleLabel', { sku: v.sku })}</VisuallyHidden>
                            }
                            checked={v.active}
                            disabled={action.pending}
                            onChange={(active) =>
                              void action.run(
                                () => setActive({ variables: { id: v.id, active, withCost } }),
                                active ? t('switchedOn') : t('switchedOff'),
                              )
                            }
                          />
                        ) : v.active ? (
                          t('yes')
                        ) : (
                          t('no')
                        )}
                      </Table.Cell>
                      {editable || stockable ? (
                        <Table.Cell>
                          <HStack gap="1">
                            {editable ? (
                              <Button size="xs" variant="outline" onClick={() => setEditing(v)}>
                                {t('edit')}
                              </Button>
                            ) : null}
                            {stockable ? (
                              <>
                                {stockFromPos(v) ? (
                                  <Text as="span" fontSize="xs" color="fg.muted" px="1">
                                    {tp('stockInPos')}
                                  </Text>
                                ) : (
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    onClick={() => setStocking(v)}
                                  >
                                    {t('stock')}
                                  </Button>
                                )}
                                <Link asChild fontSize="xs">
                                  <NextLink href={href(`/stock?variant=${v.id}`)}>
                                    {t('history')}
                                  </NextLink>
                                </Link>
                              </>
                            ) : null}
                          </HStack>
                        </Table.Cell>
                      ) : null}
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          </Stack>
        );
      })}
      {editing ? (
        <VariantDialog
          variant={editing}
          productPrice={product.price}
          open
          onClose={() => setEditing(null)}
        />
      ) : null}
      {stocking ? (
        <StockDialog
          variant={product.variants.find((v) => v.id === stocking.id) ?? stocking}
          open
          onClose={() => setStocking(null)}
        />
      ) : null}
    </Stack>
  );
}
