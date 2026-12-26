'use client';

import {
  Avatar,
  Box,
  CloseButton,
  Drawer,
  Flex,
  HStack,
  IconButton,
  Link,
  Menu,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { LocaleSwitch } from '@/components/LocaleSwitch';
import { useSession, useSessionManager } from '@/features/admin-auth/SessionProvider';
import { useAdminHref } from './AdminBase';
import { ChevronIcon, KeyIcon, LogoutIcon, MenuIcon, NAV_ICONS, ShopIcon } from './NavIcons';
import { screensFor, type AdminScreen } from './screens';
import styles from './shell.module.css';

/** Menu groups, in order; a screen not listed stays in the last group. */
const GROUPS: { key: 'overview' | 'sales' | 'products' | 'shop'; screens: AdminScreen['key'][] }[] =
  [
    { key: 'overview', screens: ['home', 'reports'] },
    {
      key: 'sales',
      screens: ['orders', 'customOrders', 'customers', 'refunds', 'live', 'discounts'],
    },
    { key: 'products', screens: ['catalogue', 'categories', 'stock', 'storefront'] },
    { key: 'shop', screens: ['delivery', 'outbox', 'staff', 'audit', 'settings'] },
  ];

/**
 * The dashboard frame: a dark glass sidebar with the menu in groups (by role), a glass top bar
 * with the page name, the shop link, language and the staff member's menu, and a drawer menu on
 * phones.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const state = useSession();
  const href = useAdminHref();
  const pathname = usePathname();
  const t = useTranslations('admin');
  const [menuOpen, setMenuOpen] = useState(false);
  if (state.status !== 'signedIn') return null;
  const { staff } = state;

  const home = href('/');
  const isCurrent = (path: string) => {
    const target = href(path);
    return target === home ? pathname === home : pathname.startsWith(target);
  };
  const screens = staff.mustChangePassword ? [] : screensFor(staff.role);
  const current = screens.find((s) => isCurrent(s.path)) ?? null;

  const nav = (onPick?: () => void) => (
    <SidebarBody screens={screens} isCurrent={isCurrent} onPick={onPick} />
  );

  return (
    <Flex minH="100vh" bg="bg.muted">
      {screens.length > 0 ? (
        <Box
          as="aside"
          className={styles.sidebar}
          w="64"
          flexShrink={0}
          hideBelow="lg"
          color="white"
        >
          <Box position="sticky" top="0" h="100vh">
            {nav()}
          </Box>
        </Box>
      ) : null}

      <Flex direction="column" flex="1" minW="0">
        <Box
          as="header"
          className={styles.topbar}
          position="sticky"
          top="0"
          zIndex="docked"
          px={{ base: '3', md: '6' }}
          h="16"
        >
          <HStack h="full" gap="3">
            {screens.length > 0 ? (
              <Drawer.Root
                open={menuOpen}
                onOpenChange={(e) => setMenuOpen(e.open)}
                placement="start"
              >
                <Drawer.Trigger asChild>
                  <IconButton variant="ghost" rounded="full" aria-label={t('menu')} hideFrom="lg">
                    <MenuIcon />
                  </IconButton>
                </Drawer.Trigger>
                <Portal>
                  <Drawer.Backdrop />
                  <Drawer.Positioner>
                    <Drawer.Content className={styles.sidebar} maxW="72" color="white">
                      {nav(() => setMenuOpen(false))}
                      <Drawer.CloseTrigger asChild>
                        <CloseButton
                          size="sm"
                          color="white"
                          _hover={{ bg: 'whiteAlpha.200' }}
                          aria-label={t('closeMenu')}
                        />
                      </Drawer.CloseTrigger>
                    </Drawer.Content>
                  </Drawer.Positioner>
                </Portal>
              </Drawer.Root>
            ) : null}
            <Stack gap="0" minW="0">
              <Text fontSize="xs" color="fg.muted" hideBelow="md">
                {t('title')}
              </Text>
              <Text fontWeight="bold" fontSize={{ base: 'md', md: 'lg' }} truncate>
                {current ? t(`nav.${current.key}`) : t('title')}
              </Text>
            </Stack>
            <HStack ms="auto" gap={{ base: '1', md: '3' }}>
              <ShopLink />
              <Box hideBelow="sm">
                <LocaleSwitch />
              </Box>
              <AccountMenu />
            </HStack>
          </HStack>
        </Box>

        <Box as="main" flex="1" minW="0" px={{ base: '4', md: '8' }} py={{ base: '6', md: '8' }}>
          <Box maxW="7xl" mx="auto">
            {children}
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}

function SidebarBody({
  screens,
  isCurrent,
  onPick,
}: {
  screens: AdminScreen[];
  isCurrent: (path: string) => boolean;
  onPick?: () => void;
}) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const href = useAdminHref();
  const listed = new Set(GROUPS.flatMap((g) => g.screens));
  const groups = GROUPS.map((g, i) => ({
    key: g.key,
    items: screens.filter(
      (s) => g.screens.includes(s.key) || (i === GROUPS.length - 1 && !listed.has(s.key)),
    ),
  })).filter((g) => g.items.length > 0);

  return (
    <Flex direction="column" h="full">
      <HStack gap="3" px="5" h="16" flexShrink={0}>
        <Box
          display="grid"
          placeItems="center"
          boxSize="9"
          rounded="xl"
          bg="#ffc53d"
          color="gray.900"
          fontWeight="black"
          fontSize="sm"
          shadow="0 6px 20px -6px rgb(255 197 61 / 0.7)"
          aria-hidden="true"
        >
          PMT
        </Box>
        <Stack gap="0" minW="0">
          <Text
            fontWeight="black"
            fontSize="sm"
            letterSpacing="tight"
            textTransform="uppercase"
            truncate
          >
            {tc('appName')}
          </Text>
          <Text fontSize="xs" color="whiteAlpha.600">
            {t('title')}
          </Text>
        </Stack>
      </HStack>

      <Box
        as="nav"
        aria-label={t('menu')}
        flex="1"
        overflowY="auto"
        className={styles.scroll}
        px="3"
        pb="6"
      >
        {groups.map((g) => (
          <Stack key={g.key} gap="0.5" mt="5">
            <Text
              px="3"
              mb="1.5"
              fontSize="2xs"
              fontWeight="bold"
              letterSpacing="0.16em"
              textTransform="uppercase"
              color="whiteAlpha.500"
            >
              {t(`navGroups.${g.key}`)}
            </Text>
            {g.items.map((s) => {
              const current = isCurrent(s.path);
              return (
                <Link
                  asChild
                  key={s.key}
                  className={styles.link}
                  position="relative"
                  display="flex"
                  alignItems="center"
                  gap="3"
                  px="3"
                  h="10"
                  rounded="xl"
                  fontSize="sm"
                  fontWeight={current ? 'semibold' : 'medium'}
                  color={current ? 'white' : 'whiteAlpha.700'}
                  _hover={{ bg: 'whiteAlpha.100', color: 'white', textDecoration: 'none' }}
                  focusVisibleRing="inside"
                  focusRingColor="#ffc53d"
                  aria-current={current ? 'page' : undefined}
                >
                  <NextLink href={href(s.path)} onClick={onPick}>
                    <Box as="span" color={current ? '#ffc53d' : 'inherit'} display="inline-flex">
                      {NAV_ICONS[s.key]}
                    </Box>
                    {t(`nav.${s.key}`)}
                  </NextLink>
                </Link>
              );
            })}
          </Stack>
        ))}
      </Box>
    </Flex>
  );
}

/** Opens the shop in a new tab (to see a change as buyers do). */
function ShopLink() {
  const t = useTranslations('admin');
  const locale = useLocale();
  return (
    <Link
      href={`/${locale}`}
      target="_blank"
      rel="noopener"
      display="inline-flex"
      alignItems="center"
      gap="2"
      h="9"
      px={{ base: '2.5', md: '3.5' }}
      rounded="full"
      fontSize="sm"
      fontWeight="medium"
      borderWidth="1px"
      borderColor="border"
      bg="bg"
      _hover={{ borderColor: 'fg', textDecoration: 'none' }}
      aria-label={t('openShop')}
    >
      <ShopIcon />
      <Text as="span" hideBelow="md">
        {t('openShop')}
      </Text>
    </Link>
  );
}

function AccountMenu() {
  const state = useSession();
  const session = useSessionManager();
  const href = useAdminHref();
  const t = useTranslations('admin');
  const [leaving, setLeaving] = useState(false);
  if (state.status !== 'signedIn') return null;
  const { staff } = state;
  const logout = async () => {
    setLeaving(true);
    await session.signOut();
  };

  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }}>
      <Menu.Trigger asChild>
        <HStack
          as="button"
          gap="2.5"
          ps="1"
          pe={{ base: '1', md: '3' }}
          h="11"
          rounded="full"
          borderWidth="1px"
          borderColor="border"
          bg="bg"
          cursor="pointer"
          _hover={{ borderColor: 'fg' }}
          aria-label={t('account')}
        >
          <Avatar.Root size="sm" bg="#0d0d0d" color="#ffc53d">
            <Avatar.Fallback name={staff.name} />
          </Avatar.Root>
          <Stack gap="0" textAlign="start" hideBelow="md">
            <Text fontSize="sm" fontWeight="semibold" lineHeight="1.2" maxW="40" truncate>
              {staff.name}
            </Text>
            <Text fontSize="xs" color="fg.muted" lineHeight="1.2">
              {t(`roles.${staff.role}`)}
            </Text>
          </Stack>
          <Box hideBelow="md" color="fg.muted">
            <ChevronIcon />
          </Box>
        </HStack>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content minW="56" rounded="xl" p="1.5">
            <Box px="3" py="2">
              <Text fontWeight="semibold" fontSize="sm">
                {staff.name}
              </Text>
              <Text fontSize="xs" color="fg.muted">
                {t(`roles.${staff.role}`)}
              </Text>
            </Box>
            <Menu.Separator />
            <Box px="3" py="2" hideFrom="sm">
              <LocaleSwitch />
            </Box>
            {staff.mustChangePassword ? null : (
              <Menu.Item value="password" asChild rounded="lg">
                <NextLink href={href('/password')}>
                  <KeyIcon />
                  {t('changePassword')}
                </NextLink>
              </Menu.Item>
            )}
            <Menu.Item
              value="logout"
              rounded="lg"
              color="fg.error"
              disabled={leaving}
              onClick={() => void logout()}
            >
              <LogoutIcon />
              {t('logout')}
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
