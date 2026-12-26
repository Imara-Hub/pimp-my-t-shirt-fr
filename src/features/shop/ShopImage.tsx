import type { CSSProperties } from 'react';

/**
 * A photo from the API, which already makes a small and a large WebP: the browser picks the one
 * that fits (`sizes`). `priority` for the one image that is the page's main picture (loads first),
 * else it loads when scrolled near (`lazy`). Width and height keep its place so nothing jumps.
 */
export function ShopImage({
  src,
  thumb,
  width,
  height,
  thumbWidth = 400,
  alt,
  sizes,
  priority = false,
  hidden = false,
  fit = 'cover',
  style,
}: {
  src: string;
  thumb?: string | null;
  width: number;
  height: number;
  /** The small version's width (product photos 400, banners 640). */
  thumbWidth?: number;
  alt: string;
  sizes: string;
  priority?: boolean;
  /** On the page but not visible yet (other banner slides): low priority. */
  hidden?: boolean;
  fit?: 'cover' | 'contain';
  style?: CSSProperties;
}) {
  const small = Math.min(thumbWidth, width);
  return (
    // A plain img: the API already resizes, so the Next.js image server would only add work.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={thumb && small < width ? `${thumb} ${small}w, ${src} ${width}w` : undefined}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading={priority ? undefined : 'lazy'}
      fetchPriority={priority ? 'high' : hidden ? 'low' : undefined}
      decoding="async"
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: fit,
        ...style,
      }}
    />
  );
}
