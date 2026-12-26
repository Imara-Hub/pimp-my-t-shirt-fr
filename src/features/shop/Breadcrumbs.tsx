import { Box, HStack, Link, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';

/** Where the page sits: Home / Category / Product. The last one is the current page. */
export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const t = useTranslations('shop.nav');
  return (
    <Box as="nav" aria-label={t('breadcrumb')} fontSize="xs" color="fg.muted">
      <HStack as="ol" gap="1.5" wrap="wrap" listStyleType="none">
        {items.map((item, i) => (
          <HStack as="li" key={i} gap="1.5">
            {i > 0 ? <span aria-hidden="true">/</span> : null}
            {item.href ? (
              <Link asChild color="fg.muted">
                <NextLink href={item.href}>{item.label}</NextLink>
              </Link>
            ) : (
              <Text as="span" aria-current="page" color="fg" lineClamp={1}>
                {item.label}
              </Text>
            )}
          </HStack>
        ))}
      </HStack>
    </Box>
  );
}
