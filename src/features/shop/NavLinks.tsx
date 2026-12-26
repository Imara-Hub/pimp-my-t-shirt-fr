'use client';

import { Box, Button, Menu, Portal } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import type { NavLink } from './nav-links';

/**
 * The computer menu: pill links, the page the buyer is on marked (and announced as current). The
 * names come from the admin, so their length is unknown: the links wrap in a one-line box, the
 * ones pushed to a second (clipped) line are taken out of the tab order and listed under "More".
 * A link is never cut in half.
 */
export function NavLinks({ links, label }: { links: NavLink[]; label: string }) {
  const t = useTranslations('shop.nav');
  const pathname = usePathname();
  const rowRef = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState(links.length);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      const items = [...row.children] as HTMLElement[];
      const top = items[0]?.offsetTop ?? 0;
      const firstHidden = items.findIndex((item) => item.offsetTop > top);
      setShown(firstHidden === -1 ? items.length : firstHidden);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [links]);

  const more = links.slice(shown);
  return (
    <Box as="nav" aria-label={label} hideBelow="lg" display="flex" alignItems="center" minW="0">
      <Box
        as="ul"
        ref={rowRef}
        listStyle="none"
        display="flex"
        flexWrap="wrap"
        justifyContent="center"
        alignItems="center"
        columnGap="0.5"
        h="9"
        overflow="hidden"
        minW="0"
      >
        {links.map((l, i) => {
          const current = pathname === l.href;
          const hidden = i >= shown;
          return (
            <Box as="li" key={l.href} display="flex" alignItems="center" h="9">
              <Box
                asChild
                whiteSpace="nowrap"
                fontSize="sm"
                fontWeight="medium"
                px="2.5"
                py="1.5"
                rounded="full"
                color={current ? 'fg' : 'fg.muted'}
                bg={current ? 'blackAlpha.100' : undefined}
                transition="background-color 0.2s, color 0.2s"
                _hover={{ bg: 'blackAlpha.100', color: 'fg' }}
                focusVisibleRing="outside"
              >
                <NextLink
                  href={l.href}
                  aria-current={current ? 'page' : undefined}
                  tabIndex={hidden ? -1 : undefined}
                  aria-hidden={hidden ? true : undefined}
                >
                  {l.label}
                </NextLink>
              </Box>
            </Box>
          );
        })}
      </Box>
      {more.length > 0 ? (
        <Menu.Root positioning={{ placement: 'bottom-end' }}>
          <Menu.Trigger asChild>
            <Button
              variant="ghost"
              size="sm"
              rounded="full"
              flexShrink={0}
              color="fg.muted"
              fontWeight="medium"
              _hover={{ bg: 'blackAlpha.100', color: 'fg' }}
            >
              {t('more')}
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="none">
                <path
                  d="M6 9l6 6 6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content
                className="chakra-theme light"
                rounded="2xl"
                p="1.5"
                minW="52"
                bg="whiteAlpha.900"
                backdropFilter="saturate(180%) blur(18px)"
                shadow="lg"
              >
                {more.map((l) => (
                  <Menu.Item key={l.href} value={l.href} asChild rounded="xl" cursor="pointer">
                    <NextLink href={l.href} aria-current={pathname === l.href ? 'page' : undefined}>
                      {l.label}
                    </NextLink>
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      ) : null}
    </Box>
  );
}
