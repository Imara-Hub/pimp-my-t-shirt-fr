import { Container, Heading, Text } from '@chakra-ui/react';
import { getTranslations } from 'next-intl/server';

export default async function HomePage() {
  const t = await getTranslations();
  return (
    <Container maxW="4xl" py="16">
      <Heading size="2xl">{t('common.appName')}</Heading>
      <Text mt="4" color="fg.muted">
        {t('home.comingSoon')}
      </Text>
    </Container>
  );
}
