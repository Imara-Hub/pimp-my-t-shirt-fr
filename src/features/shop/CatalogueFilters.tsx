'use client';

import { Box, Button, HStack, Input, Link, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { FormEvent } from 'react';
import { COLOUR_FAMILIES, FAMILY_SWATCH } from '@/lib/colour-families';
import { SIZES, sizeLabel } from '@/lib/sizes';
import { clearFiltersHref, type CatalogueParams } from './catalogue-params';

/** The address for a filled-in filter form: only the fields with a value. */
function searchFromForm(form: HTMLFormElement): string {
  const out = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (typeof value === 'string' && value.trim() !== '') out.append(key, value.trim());
  }
  const text = out.toString();
  return text ? `?${text}` : '';
}

/**
 * Filters for a product list. A plain form (works before the script has loaded); with the script
 * a tick changes the list at once, and the price range when it is applied.
 */
export function CatalogueFilters({
  params,
  basePath,
  idPrefix,
  onApplied,
}: {
  params: CatalogueParams;
  basePath: string;
  /** Ids must differ when the form is on the page twice (sidebar and phone panel). */
  idPrefix: string;
  onApplied?: () => void;
}) {
  const t = useTranslations('shop.catalogue');
  const tc = useTranslations('enums.colourFamily');
  const router = useRouter();
  const apply = (form: HTMLFormElement) => {
    router.push(`${basePath}${searchFromForm(form)}`, { scroll: false });
    onApplied?.();
  };
  const onChange = (e: FormEvent<HTMLFormElement>) => {
    const target = e.target as HTMLInputElement;
    // Prices are applied with their button (not on every key).
    if (target.name === 'min' || target.name === 'max') return;
    apply(e.currentTarget);
  };

  return (
    <form
      action={basePath}
      method="get"
      onChange={onChange}
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
    >
      {params.q ? <input type="hidden" name="q" value={params.q} /> : null}
      {params.sort !== 'NEWEST' ? <input type="hidden" name="sort" value={params.sort} /> : null}
      {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
      <Stack gap="6">
        <Group title={t('size')}>
          <HStack gap="2" wrap="wrap">
            {SIZES.map((s) => (
              <Box as="label" key={s} position="relative" cursor="pointer">
                <input
                  type="checkbox"
                  name="size"
                  value={s}
                  defaultChecked={params.sizes.includes(s)}
                  className="peer"
                  style={{ position: 'absolute', opacity: 0, inset: 0, cursor: 'pointer' }}
                />
                <Box
                  minW="11"
                  h="9"
                  px="2"
                  display="grid"
                  placeItems="center"
                  borderWidth="1px"
                  borderColor="border.emphasized"
                  rounded="full"
                  fontSize="sm"
                  fontWeight="semibold"
                  transition="background-color 0.15s, color 0.15s, border-color 0.15s"
                  _hover={{ borderColor: 'fg' }}
                  _peerChecked={{
                    bg: 'brand.solid',
                    color: 'brand.contrast',
                    borderColor: 'brand.solid',
                  }}
                  _peerFocusVisible={{
                    outline: '2px solid',
                    outlineColor: 'colorPalette.focusRing',
                    outlineOffset: '2px',
                  }}
                >
                  {sizeLabel(s)}
                </Box>
              </Box>
            ))}
          </HStack>
        </Group>

        <Group title={t('colour')}>
          <Box display="grid" gridTemplateColumns="repeat(2, minmax(0, 1fr))" gap="1">
            {COLOUR_FAMILIES.map((f) => (
              <Box as="label" key={f} position="relative" cursor="pointer">
                <input
                  type="checkbox"
                  name="colour"
                  value={f}
                  defaultChecked={params.colours.includes(f)}
                  className="peer"
                  style={{ position: 'absolute', opacity: 0, inset: 0, cursor: 'pointer' }}
                />
                <HStack
                  gap="2"
                  px="2"
                  py="1.5"
                  h="full"
                  rounded="lg"
                  fontSize="sm"
                  borderWidth="1px"
                  borderColor="transparent"
                  _hover={{ bg: 'bg.muted' }}
                  _peerChecked={{ bg: 'bg.muted', borderColor: 'fg', fontWeight: 'semibold' }}
                  _peerFocusVisible={{
                    outline: '2px solid',
                    outlineColor: 'colorPalette.focusRing',
                    outlineOffset: '2px',
                  }}
                >
                  <Box
                    boxSize="4"
                    flexShrink={0}
                    rounded="full"
                    borderWidth="2px"
                    borderColor="white"
                    outline="1px solid"
                    outlineColor="blackAlpha.300"
                    style={{ background: FAMILY_SWATCH[f] }}
                  />
                  <Text as="span" lineHeight="1.25">
                    {tc(f)}
                  </Text>
                </HStack>
              </Box>
            ))}
          </Box>
        </Group>

        <Group title={t('price')}>
          <HStack gap="2" align="end">
            <Stack gap="1" flex="1">
              <Text asChild fontSize="xs" color="fg.muted">
                <label htmlFor={`${idPrefix}-min`}>{t('minPrice')}</label>
              </Text>
              <Input
                id={`${idPrefix}-min`}
                name="min"
                inputMode="numeric"
                size="sm"
                rounded="full"
                defaultValue={params.min ?? ''}
                autoComplete="off"
              />
            </Stack>
            <Stack gap="1" flex="1">
              <Text asChild fontSize="xs" color="fg.muted">
                <label htmlFor={`${idPrefix}-max`}>{t('maxPrice')}</label>
              </Text>
              <Input
                id={`${idPrefix}-max`}
                name="max"
                inputMode="numeric"
                size="sm"
                rounded="full"
                defaultValue={params.max ?? ''}
                autoComplete="off"
              />
            </Stack>
            <Button type="submit" size="sm" rounded="full" px="4">
              {t('apply')}
            </Button>
          </HStack>
        </Group>

        <Tick name="stock" value="1" checked={params.inStock}>
          {t('inStock')}
        </Tick>

        <Link
          asChild
          alignSelf="start"
          fontSize="sm"
          fontWeight="semibold"
          px="4"
          h="9"
          display="inline-flex"
          alignItems="center"
          rounded="full"
          borderWidth="1px"
          borderColor="border.emphasized"
          _hover={{
            bg: 'brand.solid',
            color: 'brand.contrast',
            borderColor: 'brand.solid',
            textDecoration: 'none',
          }}
        >
          <NextLink href={clearFiltersHref(params, basePath)} onClick={onApplied}>
            {t('clear')}
          </NextLink>
        </Link>
      </Stack>
    </form>
  );
}

/** A plain checkbox (its change reaches the form, and it works before the script loads). */
function Tick({
  name,
  value,
  checked,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  children: React.ReactNode;
}) {
  return (
    <HStack as="label" gap="2" fontSize="sm" cursor="pointer">
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={checked}
        style={{ width: '1rem', height: '1rem', accentColor: '#1d4ed8' }}
      />
      {children}
    </HStack>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Stack
      as="fieldset"
      gap="2.5"
      border="0"
      p="0"
      m="0"
      pb="6"
      borderBottomWidth="1px"
      borderColor="border.muted"
    >
      <Text
        as="legend"
        fontSize="xs"
        fontWeight="bold"
        letterSpacing="0.14em"
        textTransform="uppercase"
        mb="3"
      >
        {title}
      </Text>
      {children}
    </Stack>
  );
}
