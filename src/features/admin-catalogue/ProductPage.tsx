'use client';

import { useQuery } from '@apollo/client/react';
import {
  AspectRatio,
  Badge,
  Box,
  Button,
  DataList,
  Flex,
  Heading,
  HStack,
  Image,
  Link,
  SimpleGrid,
  Stack,
  Text,
  VisuallyHidden,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { ColourSwatch } from '@/components/admin/ColourSwatch';
import { ContentDialog } from '@/components/admin/ContentDialog';
import { EmptyText } from '@/components/admin/EmptyText';
import { Money } from '@/components/admin/Money';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useCan } from '@/features/admin-shell/use-staff';
import { CatalogueProductDocument, type ProductFieldsFragment } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { AddVariantsDialog } from './AddVariantsDialog';
import { ColourDialog } from './ColourDialog';
import { ColourPhotos } from './ColourPhotos';
import { ProductForm } from './ProductForm';
import { ProductStatusActions } from './ProductStatusActions';
import { ProductStatusBadge } from './ProductStatusBadge';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import { PosStatusBar } from '@/features/admin-pos/PosStatusBar';
import { notAvailable, posLocks, printable } from '@/features/admin-pos/pos-rules';
import { PrintedDesignDialog } from './PrintedDesignDialog';
import { VariantsTable } from './VariantsTable';

/** One product: details, status, colours with photos, sizes with prices and stock. */
export function ProductPage({ id }: { id: string }) {
  const t = useTranslations('catalogue');
  const href = useAdminHref();
  const can = useCan();
  const withCost = useWithCost();
  const { data, error, refetch } = useQuery(CatalogueProductDocument, {
    variables: { id, withCost },
  });
  const product = data?.catalogueProduct;
  const back = { href: href('/catalogue'), label: t('title') };
  if (!product) {
    return (
      <PageLoading title={t('product')} back={back} error={error} onRetry={() => void refetch()} />
    );
  }
  const editable = can('catalogue.edit');
  return (
    <Stack gap="6">
      {posLocks(product).fromPos && editable ? <PosStatusBar /> : null}
      <Overview product={product} back={back} editable={editable} />
      <DetailsSection product={product} editable={editable} />
      <ColoursSection product={product} editable={editable} />
      <SizesSection product={product} editable={editable} />
      {can('stock.manage') ? (
        <Link asChild alignSelf="start" fontSize="sm">
          <NextLink href={href(`/stock?product=${product.id}`)}>{t('stockHistory')}</NextLink>
        </Link>
      ) : null}
    </Stack>
  );
}

/** The product's details, and (for staff who may) an Edit button that opens them in a dialog. */
function DetailsSection({
  product,
  editable,
}: {
  product: ProductFieldsFragment;
  editable: boolean;
}) {
  const t = useTranslations('catalogue');
  const text = useLocalized();
  const [editing, setEditing] = useState(false);
  return (
    <Section
      title={t('details')}
      actions={
        editable ? (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            {t('editDetails')}
          </Button>
        ) : null
      }
    >
      <ProductSummary product={product} />
      {editing ? (
        <ContentDialog
          open
          onClose={() => setEditing(false)}
          title={t('editTitle', { name: text(product.name) })}
          size="lg"
        >
          <Stack gap="6">
            <ProductForm product={product} onSaved={() => setEditing(false)} />
            <DialogPhotos product={product} />
          </Stack>
        </ContentDialog>
      ) : null}
    </Section>
  );
}

/** Each colour's photos, in the edit dialog: added, moved and removed straight away (no Save needed). */
function DialogPhotos({ product }: { product: ProductFieldsFragment }) {
  const t = useTranslations('catalogue');
  const text = useLocalized();
  return (
    <Stack gap="4" borderTopWidth="1px" pt="5">
      <Stack gap="1">
        <Heading as="h3" fontSize="md" fontWeight="bold">
          {t('photos.title')}
        </Heading>
        <Text fontSize="sm" color="fg.muted">
          {t('photos.dialogHint')}
        </Text>
      </Stack>
      {product.colours.length === 0 ? (
        <EmptyText>{t('colours.none')}</EmptyText>
      ) : (
        product.colours.map((colour) => (
          <Stack key={colour.id} gap="2">
            <HStack gap="2">
              <ColourSwatch hex={colour.hex} size="5" />
              <Text fontWeight="semibold">{text(colour.name)}</Text>
            </HStack>
            <ColourPhotos productId={product.id} colour={colour} editable />
          </Stack>
        ))
      )}
    </Stack>
  );
}

function ProductSummary({ product }: { product: ProductFieldsFragment }) {
  const t = useTranslations('catalogue');
  const tp = useTranslations('pos');
  const text = useLocalized();
  const when = useDateTime();
  const withCost = useWithCost();
  const rows: [string, React.ReactNode][] = [
    [t('name'), text(product.name)],
    [t('description'), text(product.description) || '—'],
    [t('category'), product.category ? text(product.category.name) : tp('noCategory')],
    [t('slug'), product.slug],
    [t('price'), <Money key="p" amount={product.price} />],
    [t('compareAtPrice'), <Money key="c" amount={product.compareAtPrice} />],
    ...(withCost
      ? ([[t('cost'), <Money key="k" amount={product.cost} />]] as [string, React.ReactNode][])
      : []),
    [t('publishedAt'), when(product.publishedAt) || '—'],
  ];
  return (
    <DataList.Root orientation="horizontal">
      {rows.map(([label, value]) => (
        <DataList.Item key={label}>
          <DataList.ItemLabel>{label}</DataList.ItemLabel>
          <DataList.ItemValue>{value}</DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  );
}

function ColoursSection({
  product,
  editable,
}: {
  product: ProductFieldsFragment;
  editable: boolean;
}) {
  const t = useTranslations('catalogue.colours');
  const tf = useTranslations('enums.colourFamily');
  const text = useLocalized();
  const [dialog, setDialog] = useState<{ colourId?: string } | null>(null);
  const editing = product.colours.find((c) => c.id === dialog?.colourId);
  const locked = posLocks(product).colourAndSizes;
  const tp = useTranslations('pos');
  return (
    <Section
      title={t('title')}
      actions={
        editable && !locked ? (
          <Button size="sm" variant="outline" onClick={() => setDialog({})}>
            {t('add')}
          </Button>
        ) : null
      }
    >
      {locked && editable ? (
        <Text fontSize="sm" color="fg.muted" mb="4">
          {tp('coloursFromPos')}
        </Text>
      ) : null}
      {product.colours.length === 0 ? (
        <EmptyText>{t('none')}</EmptyText>
      ) : (
        <Stack gap="6">
          {product.colours.map((colour) => (
            <Stack
              key={colour.id}
              gap="3"
              borderBottomWidth="1px"
              pb="4"
              _last={{ borderBottomWidth: 0, pb: 0 }}
            >
              <HStack gap="3" wrap="wrap">
                <ColourSwatch hex={colour.hex} size="6" />
                <Text fontWeight="semibold">{text(colour.name)}</Text>
                <Text color="fg.muted" fontSize="sm">
                  {tf(colour.family)} · {colour.hex}
                </Text>
                {editable && !locked ? (
                  <Button
                    size="xs"
                    variant="ghost"
                    ms="auto"
                    onClick={() => setDialog({ colourId: colour.id })}
                  >
                    {t('edit')}
                  </Button>
                ) : null}
              </HStack>
              <ColourPhotos productId={product.id} colour={colour} editable={editable} />
            </Stack>
          ))}
        </Stack>
      )}
      {dialog ? (
        <ColourDialog
          productId={product.id}
          colour={editing}
          open
          onClose={() => setDialog(null)}
        />
      ) : null}
    </Section>
  );
}

function SizesSection({
  product,
  editable,
}: {
  product: ProductFieldsFragment;
  editable: boolean;
}) {
  const t = useTranslations('catalogue.variants');
  const [adding, setAdding] = useState(false);
  return (
    <Section
      title={t('title')}
      actions={
        editable && !posLocks(product).colourAndSizes ? (
          <Button
            size="sm"
            variant="outline"
            disabled={product.colours.length === 0}
            onClick={() => setAdding(true)}
          >
            {t('add')}
          </Button>
        ) : null
      }
    >
      {editable && product.colours.length === 0 ? (
        <EmptyText>{t('needColour')}</EmptyText>
      ) : (
        <VariantsTable product={product} />
      )}
      {adding ? (
        <AddVariantsDialog product={product} open onClose={() => setAdding(false)} />
      ) : null}
    </Section>
  );
}

/** Photo, name, status and next steps, the key figures, and what publishing still needs. */
function Overview({
  product,
  back,
  editable,
}: {
  product: ProductFieldsFragment;
  back: { href: string; label: string };
  editable: boolean;
}) {
  const t = useTranslations('catalogue');
  const tp = useTranslations('pos');
  const text = useLocalized();
  const locale = useLocale();
  const href = useAdminHref();
  const [designing, setDesigning] = useState(false);
  const photo = product.colours.find((c) => c.photos[0])?.photos[0] ?? null;
  const active = product.variants.filter((v) => v.active);
  const units = active.reduce((n, v) => n + v.available, 0);
  const low = active.some((v) => v.lowStock);
  const range = product.priceRange;
  const checks = [
    { ok: product.colours.some((c) => c.photos.length > 0), label: t('checkPhoto') },
    { ok: active.length > 0, label: t('checkSize') },
    { ok: product.category?.active ?? false, label: t('checkCategory') },
  ];
  return (
    <Stack gap="4">
      <Link
        asChild
        alignSelf="start"
        fontSize="sm"
        fontWeight="medium"
        color="fg.muted"
        _hover={{ color: 'fg', textDecoration: 'none' }}
      >
        <NextLink href={back.href}>← {back.label}</NextLink>
      </Link>
      <Box
        bg="bg"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.muted"
        shadow="xs"
        p={{ base: '4', md: '6' }}
      >
        <Flex gap={{ base: '4', md: '6' }} direction={{ base: 'column', sm: 'row' }}>
          <Box w={{ base: 'full', sm: '36', md: '44' }} flexShrink={0}>
            <AspectRatio ratio={1} rounded="xl" overflow="hidden" bg="gray.100">
              {photo ? (
                <Image src={photo.thumbnailUrl} alt="" objectFit="cover" />
              ) : (
                <Box display="grid" placeItems="center" color="fg.subtle" fontSize="xs">
                  {t('noPhoto')}
                </Box>
              )}
            </AspectRatio>
          </Box>
          <Stack gap="3" flex="1" minW="0">
            <Text
              fontSize="xs"
              fontWeight="bold"
              letterSpacing="0.12em"
              textTransform="uppercase"
              color="fg.muted"
            >
              {product.category ? text(product.category.name) : tp('noCategory')}
            </Text>
            <HStack gap="3" wrap="wrap">
              <Heading
                as="h1"
                fontSize={{ base: '2xl', md: '3xl' }}
                fontWeight="black"
                letterSpacing="-0.02em"
              >
                {text(product.name)}
              </Heading>
              <ProductStatusBadge status={product.status} />
              {product.pos ? (
                <Badge colorPalette="purple">{tp('code', { code: product.pos.code })}</Badge>
              ) : null}
            </HStack>
            <PosNote product={product} />
            {product.status === 'DRAFT' ? (
              <Text fontSize="sm" color="fg.muted">
                {t('draftIntro')}
              </Text>
            ) : null}
            <HStack gap="2" wrap="wrap">
              {editable ? <ProductStatusActions id={product.id} status={product.status} /> : null}
              {product.status === 'PUBLISHED' ? (
                <Button asChild size="sm" variant="outline" rounded="full">
                  <a href={`/${locale}/products/${product.slug}`} target="_blank" rel="noopener">
                    {t('viewInShop')} ↗
                  </a>
                </Button>
              ) : null}
              {editable && printable(product) ? (
                <Button
                  size="sm"
                  variant="outline"
                  rounded="full"
                  onClick={() => setDesigning(true)}
                >
                  + {tp('newDesign')}
                </Button>
              ) : null}
              {product.printBase ? (
                <Button asChild size="sm" variant="ghost" rounded="full">
                  <NextLink href={href(`/catalogue/${product.printBase.id}`)}>
                    {tp('printedOn')}: {text(product.printBase.name)}
                  </NextLink>
                </Button>
              ) : null}
            </HStack>
          </Stack>
        </Flex>

        <SimpleGrid columns={{ base: 2, md: 4 }} gap="3" mt="5">
          <Fact label={t('overviewPrice')}>
            {range && range.min !== range.max ? (
              <>
                <Money amount={range.min} /> – <Money amount={range.max} />
              </>
            ) : (
              <Money amount={range?.min ?? product.price} />
            )}
          </Fact>
          <Fact label={t('overviewColours')}>
            <HStack gap="2">
              <span>{product.colours.length}</span>
              <HStack gap="1">
                {product.colours.slice(0, 5).map((c) => (
                  <Box
                    key={c.id}
                    boxSize="3.5"
                    rounded="full"
                    bg={c.hex}
                    borderWidth="1px"
                    borderColor="blackAlpha.300"
                  />
                ))}
              </HStack>
            </HStack>
          </Fact>
          <Fact label={t('overviewSizes')}>{active.length}</Fact>
          <Fact label={t('overviewStock')} warn={low}>
            {formatCount(units)}
            {low ? (
              <Text as="span" fontSize="xs" fontWeight="semibold" ms="2">
                {t('lowStock')}
              </Text>
            ) : null}
          </Fact>
        </SimpleGrid>

        {product.status === 'DRAFT' ? (
          <Box mt="5" p="4" rounded="xl" bg="bg.subtle">
            <Text fontSize="sm" fontWeight="bold" mb="2">
              {t('checklist')}
            </Text>
            <Stack as="ul" gap="1.5" listStyleType="none" m="0" p="0">
              {checks.map((c) => (
                <HStack as="li" key={c.label} gap="2.5" fontSize="sm">
                  <Box
                    display="grid"
                    placeItems="center"
                    boxSize="5"
                    rounded="full"
                    fontSize="2xs"
                    fontWeight="bold"
                    bg={c.ok ? 'green.solid' : 'bg'}
                    color={c.ok ? 'white' : 'fg.muted'}
                    borderWidth={c.ok ? '0' : '1.5px'}
                    borderColor="border.emphasized"
                    aria-hidden="true"
                  >
                    {c.ok ? '✓' : ''}
                  </Box>
                  <Text color={c.ok ? 'fg' : 'fg.muted'}>{c.label}</Text>
                  <VisuallyHidden>{c.ok ? '✓' : '✗'}</VisuallyHidden>
                </HStack>
              ))}
            </Stack>
          </Box>
        ) : null}
      </Box>
      {designing ? (
        <PrintedDesignDialog base={product} open onClose={() => setDesigning(false)} />
      ) : null}
    </Stack>
  );
}

/** Where a POS product's details are changed, and whether the POS has it off sale. */
function PosNote({ product }: { product: ProductFieldsFragment }) {
  const tp = useTranslations('pos');
  const text = useLocalized();
  if (!posLocks(product).fromPos) return null;
  const offSale = notAvailable(product);
  return (
    <Stack gap="1" fontSize="sm">
      <Text color="fg.muted">
        {product.printBase
          ? tp('designHint', { name: text(product.printBase.name) })
          : tp('lockedHint')}
      </Text>
      {offSale ? (
        <Text color="orange.fg" fontWeight="semibold">
          {tp('offSale')}
        </Text>
      ) : null}
    </Stack>
  );
}

function Fact({ label, warn, children }: { label: string; warn?: boolean; children: ReactNode }) {
  return (
    <Stack
      gap="1"
      p="3.5"
      rounded="xl"
      bg={warn ? 'orange.subtle' : 'bg.subtle'}
      color={warn ? 'orange.fg' : undefined}
    >
      <Text fontSize="xs" color={warn ? 'orange.fg' : 'fg.muted'} fontWeight="medium">
        {label}
      </Text>
      <Box fontWeight="black" fontSize="lg">
        {children}
      </Box>
    </Stack>
  );
}
