import { Box, Button, Heading, HStack, Stack, Text } from '@chakra-ui/react';
import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';
import type { ShopHomeQuery } from '@/graphql/generated/graphql';
import { pickText } from '@/lib/pick-text';
import { ArrowIcon } from './ArrowIcon';
import { HeroCarousel } from './HeroCarousel';
import styles from './hero.module.css';
import { ShopImage } from './ShopImage';
import { ShopLink } from './ShopLink';

type Banner = ShopHomeQuery['homeBanners'][number];

const step = (n: number) => ({ ['--step' as string]: n }) as CSSProperties;

/**
 * The home hero from the dashboard's banners: a rounded card with the picture (the tall phone
 * picture on phones when there is one), a deep shade so the words always read, the banner's title,
 * text and button, and a second button to every product. The first banner is the page's main
 * picture (loads first), the others wait.
 */
export async function HomeBanners({ banners, locale }: { banners: Banner[]; locale: string }) {
  const [t, tNav] = await Promise.all([getTranslations('shop.home'), getTranslations('shop.nav')]);
  if (banners.length === 0) return null;
  const phoneAspect = banners.some((b) => b.mobileImageUrl) ? '4 / 5' : '4 / 3';
  const total = String(banners.length).padStart(2, '0');

  return (
    <Box w="full" px={{ base: '3', md: '6' }} pt={{ base: '3', md: '4' }} maxW="7xl" mx="auto">
      <Box
        position="relative"
        aspectRatio={{ base: phoneAspect, md: '16 / 7', xl: '8 / 3' }}
        rounded={{ base: '2xl', md: '3xl' }}
        overflow="hidden"
        bg="#0b2a6b"
        shadow="0 30px 60px -30px rgb(11 42 107 / 0.45)"
      >
        <HeroCarousel label={t('banners')}>
          {banners.map((b, i) => {
            const title = pickText(b.title, locale);
            const text = pickText(b.text, locale);
            const button = pickText(b.buttonLabel, locale);
            const toAll = b.link !== '/products';
            return (
              <Box key={b.id} position="relative" h="full" overflow="hidden">
                <Box className={styles.media} position="absolute" inset="0">
                  <picture>
                    {b.mobileImageUrl ? (
                      <source
                        media="(max-width: 47.99em)"
                        srcSet={
                          b.mobileImageThumbnailUrl
                            ? `${b.mobileImageThumbnailUrl} 640w, ${b.mobileImageUrl} 1600w`
                            : b.mobileImageUrl
                        }
                        sizes="100vw"
                      />
                    ) : null}
                    <ShopImage
                      src={b.imageUrl}
                      thumb={b.imageThumbnailUrl}
                      thumbWidth={640}
                      width={2400}
                      height={900}
                      alt=""
                      sizes="(min-width: 80rem) 80rem, 100vw"
                      priority={i === 0}
                      hidden={i > 0}
                    />
                  </picture>
                </Box>
                {/* Shade: deep where the words are, clear over the shirts. */}
                <Box
                  position="absolute"
                  inset="0"
                  bgGradient="to-t"
                  gradientFrom="blackAlpha.800"
                  gradientVia="blackAlpha.400"
                  gradientTo="transparent"
                  md={{
                    bgGradient: 'to-r',
                    gradientFrom: 'blackAlpha.800',
                    gradientVia: 'blackAlpha.500',
                  }}
                />
                <Box
                  position="absolute"
                  inset="0"
                  bgImage="linear-gradient(to top, rgb(0 0 0 / 0.45), transparent 40%)"
                  hideBelow="md"
                />
                <Stack
                  position="absolute"
                  insetX={{ base: '5', md: '20', lg: '24' }}
                  bottom={{ base: '16', md: 'auto' }}
                  top={{ md: '50%' }}
                  transform={{ md: 'translateY(-50%)' }}
                  maxW={{ md: '52%', lg: '46%' }}
                  gap={{ base: '3', md: '4' }}
                  color="white"
                >
                  <HStack
                    className={styles.reveal}
                    style={step(0)}
                    gap="3"
                    fontSize="xs"
                    fontWeight="bold"
                    letterSpacing="0.2em"
                    color="accent.300"
                    aria-hidden="true"
                  >
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    <Box h="1px" w="8" bg="whiteAlpha.600" />
                    <Box as="span" color="whiteAlpha.700">
                      {total}
                    </Box>
                  </HStack>
                  <Heading
                    as={i === 0 ? 'h1' : 'h2'}
                    className={styles.reveal}
                    style={step(1)}
                    fontSize={{ base: '3xl', md: '5xl', lg: '6xl' }}
                    fontWeight="black"
                    lineHeight="0.98"
                    letterSpacing="-0.03em"
                    textWrap="balance"
                    textShadow="0 2px 24px rgb(0 0 0 / 0.35)"
                  >
                    {title}
                  </Heading>
                  {text ? (
                    <Text
                      className={styles.reveal}
                      style={step(2)}
                      fontSize={{ base: 'sm', md: 'lg' }}
                      color="whiteAlpha.900"
                      maxW="md"
                      textWrap="pretty"
                    >
                      {text}
                    </Text>
                  ) : null}
                  <HStack
                    className={styles.reveal}
                    style={step(3)}
                    gap="3"
                    pt={{ base: '1', md: '2' }}
                    flexWrap="wrap"
                  >
                    {b.link ? (
                      <Button
                        asChild
                        className={styles.cta}
                        colorPalette="accent"
                        rounded="full"
                        h={{ base: '11', md: '12' }}
                        px={{ base: '5', md: '7' }}
                        fontSize={{ base: 'sm', md: 'md' }}
                        fontWeight="bold"
                      >
                        <ShopLink locale={locale} link={b.link} _hover={{ textDecoration: 'none' }}>
                          {button || t('shopNow')}
                          <ArrowIcon size={18} />
                        </ShopLink>
                      </Button>
                    ) : null}
                    {toAll ? (
                      <Button
                        asChild
                        className={styles.glass}
                        variant="plain"
                        rounded="full"
                        h={{ base: '11', md: '12' }}
                        px={{ base: '5', md: '6' }}
                        fontSize={{ base: 'sm', md: 'md' }}
                        fontWeight="semibold"
                      >
                        <ShopLink
                          locale={locale}
                          link="/products"
                          _hover={{ textDecoration: 'none' }}
                        >
                          {tNav('allProducts')}
                        </ShopLink>
                      </Button>
                    ) : null}
                  </HStack>
                </Stack>
              </Box>
            );
          })}
        </HeroCarousel>
      </Box>
    </Box>
  );
}
