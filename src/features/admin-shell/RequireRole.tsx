'use client';

import { Alert } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { StaffRole } from '@/graphql/generated/graphql';
import { canOpen } from './screens';

/** Shows the page only to the given roles (convenience: the API checks every request). */
export function RequireRole({
  role,
  roles,
  children,
}: {
  role: StaffRole;
  roles: readonly StaffRole[];
  children: ReactNode;
}) {
  const t = useTranslations('admin');
  if (canOpen(role, roles)) return <>{children}</>;
  return (
    <Alert.Root status="warning" role="alert">
      <Alert.Indicator />
      <Alert.Title>{t('noAccess')}</Alert.Title>
    </Alert.Root>
  );
}
