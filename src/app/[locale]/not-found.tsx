import { Button, Container, Heading, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { shopHref } from '@/lib/shop-path';

/** A product, category or page that is not in the shop (also drafts and archived products). */
export default async function ShopNotFound() {
  const [t, locale] = await Promise.all([getTranslations('shop.page'), getLocale()]);
  return (
    <Container maxW="xl" py={{ base: '16', md: '24' }} textAlign="center">
      <Stack gap="4" align="center">
        <Text fontSize="5xl" fontWeight="black" aria-hidden="true">
          404
        </Text>
        <Heading as="h1" fontSize="2xl">
          {t('notFoundTitle')}
        </Heading>
        <Text color="fg.muted">{t('notFoundText')}</Text>
        <Stack direction={{ base: 'column', sm: 'row' }} gap="3" mt="2">
          <Button asChild rounded="full">
            <NextLink href={shopHref(locale, '/products')}>{t('browse')}</NextLink>
          </Button>
          <Button asChild rounded="full" variant="outline">
            <NextLink href={shopHref(locale)}>{t('backHome')}</NextLink>
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}
