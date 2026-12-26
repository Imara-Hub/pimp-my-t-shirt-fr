'use client';

import { AspectRatio, Box, HStack, IconButton, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import type { ShopPhotoFragment } from '@/graphql/generated/graphql';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { ShopImage } from './ShopImage';
import { NO_SCROLLBAR } from './scroll';

/**
 * The chosen colour's photos: swipe on a phone (snapping to each), or the small pictures below.
 * The first photo is the page's main picture (loads first).
 */
export function ProductGallery({ photos, name }: { photos: ShopPhotoFragment[]; name: string }) {
  const t = useTranslations('shop.product');
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  if (photos.length === 0) {
    return (
      <AspectRatio ratio={1} bg="gray.100" rounded="3xl">
        <Text color="fg.muted">{t('noPhoto')}</Text>
      </AspectRatio>
    );
  }
  const show = (i: number) => {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <Box>
      <Box position="relative">
        <Box
          ref={track}
          display="flex"
          overflowX="auto"
          scrollSnapType="x mandatory"
          rounded={{ base: '2xl', md: '3xl' }}
          bg="gray.100"
          aria-label={t('photosOf', { name })}
          role="region"
          tabIndex={0}
          css={NO_SCROLLBAR}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
        >
          {photos.map((p, i) => (
            <Box key={p.url} flex="0 0 100%" scrollSnapAlign="start" aspectRatio="1">
              <ShopImage
                src={p.url}
                thumb={p.thumbnailUrl}
                width={p.width}
                height={p.height}
                alt={t('photo', { name, n: i + 1 })}
                sizes="(min-width: 62em) 55vw, 100vw"
                priority={i === 0}
                hidden={i > 0}
              />
            </Box>
          ))}
        </Box>
        {photos.length > 1 ? (
          <>
            <Box
              position="absolute"
              bottom="4"
              insetEnd="4"
              px="3"
              py="1"
              rounded="full"
              bg="blackAlpha.700"
              color="white"
              fontSize="xs"
              fontWeight="semibold"
              hideFrom="md"
              aria-hidden="true"
            >
              {index + 1} / {photos.length}
            </Box>
            {([-1, 1] as const).map((dir) => (
              <IconButton
                key={dir}
                position="absolute"
                top="50%"
                transform="translateY(-50%)"
                insetStart={dir < 0 ? '4' : undefined}
                insetEnd={dir > 0 ? '4' : undefined}
                rounded="full"
                size="sm"
                bg="whiteAlpha.900"
                color="gray.900"
                shadow="md"
                _hover={{ bg: 'white' }}
                hideBelow="md"
                disabled={dir < 0 ? index === 0 : index === photos.length - 1}
                aria-label={dir < 0 ? t('previousPhoto') : t('nextPhoto')}
                onClick={() => show(index + dir)}
              >
                {dir < 0 ? <ChevronLeftIcon /> : <ChevronRightIcon />}
              </IconButton>
            ))}
          </>
        ) : null}
      </Box>
      {photos.length > 1 ? (
        <HStack gap="2.5" mt="3" overflowX="auto" css={NO_SCROLLBAR}>
          {photos.map((p, i) => (
            <Box
              key={p.url}
              as="button"
              onClick={() => show(i)}
              aria-label={t('showPhoto', { n: i + 1 })}
              aria-current={i === index ? 'true' : undefined}
              boxSize={{ base: '14', md: '20' }}
              flexShrink={0}
              rounded="xl"
              overflow="hidden"
              borderWidth="2px"
              borderColor={i === index ? 'brand.solid' : 'transparent'}
              opacity={i === index ? 1 : 0.7}
              transition="opacity 0.2s, border-color 0.2s"
              _hover={{ opacity: 1 }}
              bg="gray.100"
              cursor="pointer"
            >
              <ShopImage
                src={p.thumbnailUrl}
                width={Math.min(400, p.width)}
                height={Math.min(400, p.height)}
                alt=""
                sizes="80px"
              />
            </Box>
          ))}
        </HStack>
      ) : null}
    </Box>
  );
}
