import { Box, type BoxProps } from '@chakra-ui/react';
import type { ShirtSize } from '@/graphql/generated/graphql';
import { pickText, type Localized } from '@/lib/pick-text';
import { sizeLabel } from '@/lib/sizes';

/** An item's small photo (cart, added panel, checkout); grey when the API has none. */
export function LineThumb({ url, px, ...box }: { url?: string | null; px: number } & BoxProps) {
  return (
    <Box rounded="xl" overflow="hidden" bg="gray.100" flexShrink={0} {...box}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          width={px}
          height={px}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : null}
    </Box>
  );
}

/** "Black · L": the item's colour and size, leaving out what is missing. */
export function variantText(
  colourName: Localized | null | undefined,
  size: ShirtSize | null | undefined,
  locale: string,
  sizeText: (label: string) => string = (label) => label,
): string {
  return [pickText(colourName, locale), size ? sizeText(sizeLabel(size)) : '']
    .filter(Boolean)
    .join(' · ');
}
