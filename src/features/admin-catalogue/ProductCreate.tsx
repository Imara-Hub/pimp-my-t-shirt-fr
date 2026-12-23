'use client';

import { Card } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/admin/PageHeader';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { ProductForm } from './ProductForm';

export function ProductCreate() {
  const t = useTranslations('catalogue');
  const href = useAdminHref();
  return (
    <>
      <PageHeader
        title={t('newProduct')}
        intro={t('newProductIntro')}
        back={{ href: href('/catalogue'), label: t('title') }}
      />
      <Card.Root variant="outline">
        <Card.Body>
          <ProductForm />
        </Card.Body>
      </Card.Root>
    </>
  );
}
