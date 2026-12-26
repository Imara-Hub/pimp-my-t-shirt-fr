'use client';

import { HStack, Link } from '@chakra-ui/react';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALES, rememberLocale } from '@/i18n/locales';
import { switchLocalePath } from '@/lib/shop-path';

const NAMES = { sw: 'Kiswahili', en: 'English' } as const;

/**
 * SW | EN: the same page in the other language (filters kept), and the choice remembered. A full
 * page load, not an in-app move: the shared top layout holds the language of every text the
 * browser draws (and the page's `lang`), and an in-app move would keep the old one.
 */
export function ShopLocaleSwitch() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('common');
  return (
    <HStack
      gap="0.5"
      p="0.5"
      rounded="full"
      bg="blackAlpha.50"
      borderWidth="1px"
      borderColor="blackAlpha.100"
      fontSize="xs"
      role="group"
      aria-label={t('language')}
    >
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={switchLocalePath(pathname, '', l)}
          lang={l}
          aria-label={NAMES[l]}
          aria-current={l === locale ? 'true' : undefined}
          px="2.5"
          py="1"
          rounded="full"
          fontWeight="semibold"
          letterSpacing="wide"
          color={l === locale ? 'fg' : 'fg.muted'}
          bg={l === locale ? 'white' : undefined}
          shadow={l === locale ? 'xs' : undefined}
          transition="background-color 0.2s, color 0.2s"
          _hover={{ color: 'fg', textDecoration: 'none' }}
          focusVisibleRing="outside"
          onClick={(e) => {
            e.preventDefault();
            rememberLocale(l);
            window.location.assign(switchLocalePath(pathname, window.location.search, l));
          }}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </HStack>
  );
}
