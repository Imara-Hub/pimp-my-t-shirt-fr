import { Box, Container, HStack, Link, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { navLinks } from './nav-links';
import { deliveryPerks } from './perks';
import { getShopLayout } from './server';
import {
  InstagramIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  TikTokIcon,
  WhatsAppIcon,
} from './SocialIcons';

/**
 * The dark footer: what the shop offers (free delivery, pickup, WhatsApp help, only when the
 * dashboard has them), a WhatsApp / call band, the shop's links and contacts, and the social pages.
 * Every name, address and number comes from the dashboard.
 */
export async function ShopFooter({ locale }: { locale: string }) {
  const [{ shop, categories, infoPages }, t] = await Promise.all([
    getShopLayout(),
    getTranslations('shop'),
  ]);
  const name = pickText(shop.name, locale);
  const links = navLinks({ categories, infoPages }, locale);
  const c = shop.contacts;
  const pickup = pickText(shop.pickupAddress, locale);
  const whatsapp = c.whatsapp ? `https://wa.me/${c.whatsapp.replace(/\D/g, '')}` : null;
  const perks = [
    ...(await deliveryPerks(locale)),
    ...(whatsapp
      ? [{ icon: <WhatsAppIcon />, title: t('footer.perkHelp'), text: t('footer.perkHelpText') }]
      : []),
  ];

  const socials = [
    c.instagram
      ? {
          href: `https://instagram.com/${encodeURIComponent(c.instagram)}`,
          label: `Instagram @${c.instagram}`,
          icon: <InstagramIcon />,
        }
      : null,
    c.tiktok
      ? {
          href: `https://www.tiktok.com/@${encodeURIComponent(c.tiktok)}`,
          label: `TikTok @${c.tiktok}`,
          icon: <TikTokIcon />,
        }
      : null,
    whatsapp ? { href: whatsapp, label: `WhatsApp ${c.whatsapp}`, icon: <WhatsAppIcon /> } : null,
  ].filter((x) => x !== null);

  return (
    <Box as="footer" bg="#0b2a6b" color="whiteAlpha.900" mt={{ base: '16', md: '24' }}>
      <Container maxW="7xl" px={{ base: '4', md: '6' }}>
        {perks.length > 0 ? (
          <SimpleGrid
            columns={{ base: 1, md: perks.length }}
            gap={{ base: '5', md: '8' }}
            py={{ base: '8', md: '10' }}
            borderBottomWidth="1px"
            borderColor="whiteAlpha.200"
          >
            {perks.map((p) => (
              <HStack key={p.title} gap="4" align="start">
                <Box
                  display="grid"
                  placeItems="center"
                  boxSize="11"
                  flexShrink={0}
                  rounded="full"
                  bg="whiteAlpha.100"
                  color="accent.solid"
                >
                  {p.icon}
                </Box>
                <Stack gap="0.5">
                  <Text fontWeight="bold" color="white">
                    {p.title}
                  </Text>
                  <Text fontSize="sm" color="whiteAlpha.700">
                    {p.text}
                  </Text>
                </Stack>
              </HStack>
            ))}
          </SimpleGrid>
        ) : null}

        <SimpleGrid
          columns={{ base: 2, lg: 12 }}
          gap={{ base: '10', lg: '8' }}
          py={{ base: '12', md: '16' }}
        >
          <Stack gap="5" gridColumn={{ base: 'span 2', lg: 'span 4' }}>
            <HStack gap="3">
              {shop.logoThumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={shop.logoThumbnailUrl}
                  alt=""
                  width={44}
                  height={44}
                  style={{ borderRadius: '50%' }}
                />
              ) : null}
              <Text
                fontWeight="black"
                fontSize="xl"
                textTransform="uppercase"
                letterSpacing="tight"
                color="white"
              >
                {name}
              </Text>
            </HStack>
            <Text color="whiteAlpha.700" maxW="sm" fontSize="sm" lineHeight="1.7">
              {t('footer.about')}
            </Text>
            {socials.length > 0 ? (
              <HStack gap="2">
                {socials.map((s) => (
                  <Link
                    key={s.href}
                    href={s.href}
                    rel="noopener"
                    target="_blank"
                    aria-label={s.label}
                    display="grid"
                    placeItems="center"
                    boxSize="10"
                    rounded="full"
                    bg="whiteAlpha.100"
                    color="white"
                    transition="background-color 0.2s, color 0.2s, transform 0.2s"
                    _hover={{
                      bg: 'accent.solid',
                      color: 'accent.contrast',
                      transform: 'translateY(-2px)',
                    }}
                    focusVisibleRing="outside"
                  >
                    {s.icon}
                  </Link>
                ))}
              </HStack>
            ) : null}
          </Stack>

          <Column title={t('nav.shop')} span={3}>
            <FooterLink href={shopHref(locale, '/products')}>{t('nav.allProducts')}</FooterLink>
            <FooterLink href={shopHref(locale, '/track')}>{t('track.title')}</FooterLink>
            {links.categories.map((l) => (
              <FooterLink key={l.href} href={l.href}>
                {l.label}
              </FooterLink>
            ))}
          </Column>

          {links.help.length > 0 ? (
            <Column title={t('nav.help')} span={2}>
              {links.help.map((l) => (
                <FooterLink key={l.href} href={l.href}>
                  {l.label}
                </FooterLink>
              ))}
            </Column>
          ) : null}

          <Column title={t('nav.contact')} span={3} wide>
            {c.phone ? (
              <ContactLine icon={<PhoneIcon />} href={`tel:${c.phone}`}>
                {c.phone}
              </ContactLine>
            ) : null}
            {whatsapp ? (
              <ContactLine icon={<WhatsAppIcon />} href={whatsapp}>
                {t('footer.whatsappUs')}
              </ContactLine>
            ) : null}
            {c.email ? (
              <ContactLine icon={<MailIcon />} href={`mailto:${c.email}`}>
                {c.email}
              </ContactLine>
            ) : null}
            {pickup ? (
              <ContactLine icon={<PinIcon />}>
                <Text as="span" display="block" color="white" fontWeight="medium">
                  {t('footer.pickup')}
                </Text>
                {pickup}
              </ContactLine>
            ) : null}
          </Column>
        </SimpleGrid>

        <Stack
          direction={{ base: 'column', md: 'row' }}
          justify="space-between"
          gap="3"
          py="6"
          borderTopWidth="1px"
          borderColor="whiteAlpha.200"
          fontSize="xs"
          color="whiteAlpha.600"
        >
          <Text>
            © {new Date().getFullYear()} {name}. {t('footer.rights')}
          </Text>
          <Text>{t('footer.madeIn')}</Text>
        </Stack>
      </Container>
    </Box>
  );
}

function Column({
  title,
  span,
  wide = false,
  children,
}: {
  title: string;
  span: number;
  /** Takes the full width on phones (the contact lines are long). */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Stack
      gap="3"
      as="nav"
      aria-label={title}
      gridColumn={{ base: wide ? 'span 2' : undefined, lg: `span ${span}` }}
    >
      <Text
        fontSize="xs"
        fontWeight="bold"
        letterSpacing="0.16em"
        textTransform="uppercase"
        color="white"
        mb="1"
      >
        {title}
      </Text>
      {children}
    </Stack>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      asChild
      fontSize="sm"
      color="whiteAlpha.700"
      w="fit-content"
      transition="color 0.2s"
      _hover={{ color: 'accent.solid', textDecoration: 'none' }}
      focusVisibleRing="outside"
    >
      <NextLink href={href}>{children}</NextLink>
    </Link>
  );
}

function ContactLine({
  icon,
  href,
  children,
}: {
  icon: ReactNode;
  href?: string;
  children: ReactNode;
}) {
  const body = (
    <HStack as="span" gap="3" align="start">
      <Box as="span" color="accent.solid" mt="0.5" flexShrink={0}>
        {icon}
      </Box>
      <Box as="span">{children}</Box>
    </HStack>
  );
  if (!href) {
    return (
      <Box fontSize="sm" color="whiteAlpha.700">
        {body}
      </Box>
    );
  }
  return (
    <Link
      href={href}
      rel="noopener"
      fontSize="sm"
      color="whiteAlpha.700"
      transition="color 0.2s"
      _hover={{ color: 'accent.solid', textDecoration: 'none' }}
      focusVisibleRing="outside"
    >
      {body}
    </Link>
  );
}
