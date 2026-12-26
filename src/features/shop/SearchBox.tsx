import { Box, Input } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { shopHref } from '@/lib/shop-path';
import { SearchIcon } from './Icons';

/** Search the shop: a plain form (works before the page's script has loaded). */
export function SearchBox({
  locale,
  defaultValue = '',
  autoFocus = false,
}: {
  locale: string;
  defaultValue?: string;
  autoFocus?: boolean;
}) {
  const t = useTranslations('shop.search');
  return (
    <Box asChild position="relative" width="full">
      <form action={shopHref(locale, '/products')} method="get" role="search">
        <Input
          name="q"
          type="search"
          defaultValue={defaultValue}
          aria-label={t('label')}
          placeholder={t('placeholder')}
          enterKeyHint="search"
          maxLength={100}
          size="sm"
          rounded="full"
          ps="4"
          pe="10"
          autoFocus={autoFocus}
          bg="blackAlpha.50"
          borderColor="blackAlpha.100"
          transition="background-color 0.2s, border-color 0.2s"
          _hover={{ bg: 'blackAlpha.100' }}
          _focusVisible={{ bg: 'white', borderColor: 'fg' }}
        />
        <Box
          as="button"
          position="absolute"
          insetEnd="1"
          top="50%"
          transform="translateY(-50%)"
          p="1.5"
          rounded="full"
          aria-label={t('submit')}
          cursor="pointer"
        >
          <SearchIcon />
        </Box>
      </form>
    </Box>
  );
}
