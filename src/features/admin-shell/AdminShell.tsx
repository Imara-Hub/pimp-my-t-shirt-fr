'use client';

import { Badge, Box, Button, Container, Flex, HStack, Link, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { LocaleSwitch } from '@/components/LocaleSwitch';
import { useSession, useSessionManager } from '@/features/admin-auth/SessionProvider';
import { useAdminHref } from './AdminBase';
import { screensFor } from './screens';

/** The dashboard frame: header with the menu (by role), the staff member, language and logout. */
export function AdminShell({ children }: { children: ReactNode }) {
  const state = useSession();
  const session = useSessionManager();
  const href = useAdminHref();
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const [leaving, setLeaving] = useState(false);
  if (state.status !== 'signedIn') return null;
  const { staff } = state;

  const logout = async () => {
    setLeaving(true);
    await session.signOut();
  };

  return (
    <Box minH="100vh" bg="bg.muted">
      <Box as="header" bg="bg" borderBottomWidth="1px">
        <Container maxW="6xl" py="3">
          <Flex gap="4" align="center" wrap="wrap">
            <Link asChild fontWeight="bold" color="brand.fg">
              <NextLink href={href('/')}>
                {tc('appName')} · {t('title')}
              </NextLink>
            </Link>
            {staff.mustChangePassword ? null : (
              <HStack as="nav" aria-label={t('menu')} gap="3">
                {screensFor(staff.role).map((s) => (
                  <Link asChild key={s.key}>
                    <NextLink href={href(s.path)}>{t(`nav.${s.key}`)}</NextLink>
                  </Link>
                ))}
              </HStack>
            )}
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
        </Container>
      </Box>
      <Container as="main" maxW="6xl" py="8">
        {children}
      </Container>
    </Box>
  );
}
