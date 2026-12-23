'use client';

import { Badge, Box, Button, Flex, HStack, Link, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { LocaleSwitch } from '@/components/LocaleSwitch';
import { useSession, useSessionManager } from '@/features/admin-auth/SessionProvider';
import { useAdminHref } from './AdminBase';
import { screensFor } from './screens';

/** The dashboard frame: header (staff member, language, logout) and the menu by role. */
export function AdminShell({ children }: { children: ReactNode }) {
  const state = useSession();
  const session = useSessionManager();
  const href = useAdminHref();
  const pathname = usePathname();
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const [leaving, setLeaving] = useState(false);
  if (state.status !== 'signedIn') return null;
  const { staff } = state;

  const logout = async () => {
    setLeaving(true);
    await session.signOut();
  };
  const home = href('/');
  const isCurrent = (path: string) => {
    const target = href(path);
    return target === home ? pathname === home : pathname.startsWith(target);
  };

  return (
    <Box minH="100vh" bg="bg.muted">
      <Box as="header" bg="bg" borderBottomWidth="1px" px={{ base: '4', md: '6' }} py="3">
        <Flex gap="4" align="center" wrap="wrap">
          <Link asChild fontWeight="bold" color="brand.fg">
            <NextLink href={home}>
              {tc('appName')} · {t('title')}
            </NextLink>
          </Link>
          <HStack ms="auto" gap="3" wrap="wrap">
            <Stack gap="0" textAlign="end">
              <Text fontSize="sm" fontWeight="medium">
                {staff.name}
              </Text>
              <Badge size="sm" alignSelf="end">
                {t(`roles.${staff.role}`)}
              </Badge>
            </Stack>
            <LocaleSwitch />
            {staff.mustChangePassword ? null : (
              <Link asChild fontSize="sm">
                <NextLink href={href('/password')}>{t('changePassword')}</NextLink>
              </Link>
            )}
            <Button size="sm" variant="outline" onClick={logout} loading={leaving}>
              {t('logout')}
            </Button>
          </HStack>
        </Flex>
      </Box>
      <Flex direction={{ base: 'column', md: 'row' }}>
        {staff.mustChangePassword ? null : (
          <Box
            as="nav"
            aria-label={t('menu')}
            bg="bg"
            borderEndWidth={{ md: '1px' }}
            borderBottomWidth={{ base: '1px', md: '0' }}
            w={{ md: '56' }}
            flexShrink={0}
            px="3"
            py={{ base: '2', md: '4' }}
          >
            <Flex direction={{ base: 'row', md: 'column' }} gap="1" wrap="wrap">
              {screensFor(staff.role).map((s) => {
                const current = isCurrent(s.path);
                return (
                  <Link
                    asChild
                    key={s.key}
                    px="3"
                    py="2"
                    borderRadius="md"
                    fontSize="sm"
                    bg={current ? 'brand.subtle' : undefined}
                    color={current ? 'brand.fg' : undefined}
                    fontWeight={current ? 'semibold' : undefined}
                    aria-current={current ? 'page' : undefined}
                  >
                    <NextLink href={href(s.path)}>{t(`nav.${s.key}`)}</NextLink>
                  </Link>
                );
              })}
            </Flex>
          </Box>
        )}
        <Box as="main" flex="1" minW="0" px={{ base: '4', md: '8' }} py="8">
          <Box maxW="7xl" mx="auto">
            {children}
          </Box>
        </Box>
      </Flex>
    </Box>
  );
}
