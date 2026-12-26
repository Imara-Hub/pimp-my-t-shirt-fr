import { HStack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { formatTzs } from '@/lib/money';

/** The API's old price is higher than its price (both from the API; nothing worked out). */
export function isOnSale(price: number, compareAt: number | null | undefined): compareAt is number {
  return compareAt !== null && compareAt !== undefined && compareAt > price;
}

/**
 * A price exactly as the API gives it, the old price struck through when there is one, and "From"
 * when sizes cost different amounts. No "-20 %" badge: that would be worked out in the browser.
 */
export function PriceTag({
  price,
  compareAt,
  from = false,
  size = 'md',
}: {
  price: number;
  compareAt?: number | null;
  from?: boolean;
  size?: 'md' | 'lg' | 'xl';
}) {
  const t = useTranslations('shop.card');
  const amount = formatTzs(price);
  const onSale = isOnSale(price, compareAt);
  return (
    <HStack gap="2" wrap="wrap" align="baseline">
      <Text
        as="span"
        fontWeight="bold"
        fontSize={
          size === 'xl'
            ? { base: '2xl', md: '3xl' }
            : size === 'lg'
              ? 'xl'
              : { base: 'sm', md: 'md' }
        }
        letterSpacing={size === 'xl' ? '-0.02em' : undefined}
        color={onSale ? 'sale' : 'fg'}
        whiteSpace="nowrap"
      >
        {from ? t('from', { price: amount }) : amount}
      </Text>
      {onSale ? (
        <Text
          as="s"
          color="fg.muted"
          fontSize={size === 'xl' ? 'lg' : size === 'lg' ? 'md' : 'xs'}
          whiteSpace="nowrap"
          aria-label={t('wasPrice', { price: formatTzs(compareAt) })}
        >
          {formatTzs(compareAt)}
        </Text>
      ) : null}
    </HStack>
  );
}
