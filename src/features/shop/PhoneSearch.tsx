'use client';

import { IconButton } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CloseIcon, SearchIcon } from './Icons';
import { SearchBox } from './SearchBox';
import styles from './shop-header.module.css';

/** Phones: a search button in the bar opens the search field just under it (Esc closes it). */
export function PhoneSearch({ locale }: { locale: string }) {
  const t = useTranslations('shop.search');
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        variant="ghost"
        rounded="full"
        size="sm"
        hideFrom="md"
        aria-label={open ? t('close') : t('open')}
        aria-expanded={open}
        aria-controls="shop-phone-search"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <CloseIcon /> : <SearchIcon />}
      </IconButton>
      {open ? (
        <div
          id="shop-phone-search"
          className={styles.panel}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
        >
          <SearchBox locale={locale} autoFocus />
        </div>
      ) : null}
    </>
  );
}
