'use client';

import { Box, CloseButton, Drawer, IconButton, Link, Portal, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { MenuIcon } from './Icons';
import type { NavLink } from './nav-links';
import { ShopLocaleSwitch } from './ShopLocaleSwitch';

/** The phone menu: categories, help pages and the language, in a panel from the side. */
export function MobileMenu({ shop, help }: { shop: NavLink[]; help: NavLink[] }) {
  const t = useTranslations('shop.nav');
  const [open, setOpen] = useState(false);
  // Choosing a link closes the menu (the page changes under it).
  const close = () => setOpen(false);

  return (
    <Drawer.Root open={open} onOpenChange={(e) => setOpen(e.open)} placement="start">
      <Drawer.Trigger asChild>
        <IconButton variant="ghost" size="sm" rounded="full" aria-label={t('menu')} hideFrom="lg">
          <MenuIcon />
        </IconButton>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content maxW="xs">
            <Drawer.Header>
              <Drawer.Title>{t('menu')}</Drawer.Title>
            </Drawer.Header>
            <Drawer.Body>
              <Stack gap="6" asChild>
                <nav aria-label={t('mainNav')}>
                  <LinkList title={t('shop')} links={shop} onChoose={close} large />
                  <LinkList title={t('help')} links={help} onChoose={close} />
                  <Box>
                    <ShopLocaleSwitch />
                  </Box>
                </nav>
              </Stack>
            </Drawer.Body>
            <Drawer.CloseTrigger asChild>
              <CloseButton size="sm" aria-label={t('closeMenu')} />
            </Drawer.CloseTrigger>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}

function LinkList({
  title,
  links,
  onChoose,
  large,
}: {
  title: string;
  links: NavLink[];
  onChoose: () => void;
  large?: boolean;
}) {
  if (links.length === 0) return null;
  return (
    <Stack gap="1">
      <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase" color="fg.muted">
        {title}
      </Text>
      {links.map((l) => (
        <Link key={l.href} asChild fontSize={large ? 'lg' : 'md'} py="1.5">
          <NextLink href={l.href} onClick={onChoose}>
            {l.label}
          </NextLink>
        </Link>
      ))}
    </Stack>
  );
}
