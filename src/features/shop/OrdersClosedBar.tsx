import { Box, Text } from '@chakra-ui/react';
import { getTranslations } from 'next-intl/server';

/**
 * A thin bar above the shop header while the shop takes no orders yet (the API's `ordering` query:
 * no SMS and no payment gateway). The catalogue stays open; checkout says the same thing.
 */
export async function OrdersClosedBar() {
  const t = await getTranslations('shop.cart');
  return (
    <Box bg="brand.solid" color="brand.contrast" px="4" py="2" textAlign="center" role="status">
      <Text fontSize="sm" fontWeight="medium">
        {t('ordersClosedBar')}
      </Text>
    </Box>
  );
}
