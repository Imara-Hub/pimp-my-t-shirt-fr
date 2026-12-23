'use client';

import { Button, Group } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALES, rememberLocale, type Locale } from '@/i18n/locales';

/** Swahili / English. Saves the choice in a cookie and re-renders the page in that language. */
export function LocaleSwitch() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('common');
  const choose = (next: Locale) => {
    rememberLocale(next);
    router.refresh();
  };
  return (
    <Group attached aria-label={t('language')}>
      {LOCALES.map((l) => (
        <Button
          key={l}
          size="xs"
          variant={l === locale ? 'solid' : 'outline'}
          aria-pressed={l === locale}
          lang={l}
          onClick={() => choose(l)}
        >
          {l.toUpperCase()}
        </Button>
      ))}
    </Group>
  );
}
