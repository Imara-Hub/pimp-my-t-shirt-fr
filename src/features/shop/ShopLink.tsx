import { Link, type LinkProps } from '@chakra-ui/react';
import NextLink from 'next/link';
import { shopHref } from '@/lib/shop-path';

/**
 * A link saved in the dashboard (a banner's button): a shop path gets the language added, an https
 * link opens as it is. The API only accepts these two kinds.
 */
export function ShopLink({
  locale,
  link,
  ...props
}: { locale: string; link: string } & Omit<LinkProps, 'href'>) {
  if (link.startsWith('/')) {
    return (
      <Link asChild {...props}>
        <NextLink href={shopHref(locale, link)}>{props.children}</NextLink>
      </Link>
    );
  }
  return <Link href={link} rel="noopener" {...props} />;
}
