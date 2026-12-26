import { HStack, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { formatTzs } from '@/lib/money';

/** Items, discount, delivery and total, exactly as the API gave them (cart quote or order). */
export function OrderTotals({
  subtotal,
  discount,
  discountCode,
  delivery,
  total,
}: {
  subtotal: number;
  discount: number;
  discountCode?: string | null;
  /** The delivery fee, or null while no delivery is chosen. */
  delivery: { fee: number; free: boolean } | null;
  total: number;
}) {
  const t = useTranslations('shop.cart');
  return (
    <Stack gap="2.5" fontSize="sm">
      <Row label={t('subtotal')} value={formatTzs(subtotal)} />
      {discount > 0 ? (
        <Row
          label={discountCode ? t('discountWithCode', { code: discountCode }) : t('discount')}
          value={`− ${formatTzs(discount)}`}
          tone="green.600"
        />
      ) : null}
      <Row
        label={t('delivery')}
        value={
          delivery === null
            ? t('deliveryNotChosen')
            : delivery.fee === 0
              ? t('free')
              : formatTzs(delivery.fee)
        }
        tone={delivery !== null && delivery.fee === 0 ? 'green.600' : undefined}
      />
      <HStack
        justify="space-between"
        pt="3"
        mt="1"
        borderTopWidth="1px"
        fontSize="lg"
        fontWeight="black"
      >
        <Text>{t('total')}</Text>
        <Text>{formatTzs(total)}</Text>
      </HStack>
    </Stack>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <HStack justify="space-between" gap="4">
      <Text color="fg.muted">{label}</Text>
      <Text fontWeight="semibold" color={tone}>
        {value}
      </Text>
    </HStack>
  );
}
