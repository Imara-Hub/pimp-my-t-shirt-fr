'use client';

import { useQuery } from '@apollo/client/react';
import {
  AspectRatio,
  Badge,
  Box,
  Button,
  Flex,
  Group,
  HStack,
  IconButton,
  Image,
  Input,
  InputGroup,
  Link,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Stack,
  Table,
  Text,
  VisuallyHidden,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ContentDialog } from '@/components/admin/ContentDialog';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { FilterSelect } from '@/components/form/fields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { NAV_ICONS } from '@/features/admin-shell/NavIcons';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  CatalogueProductsDocument,
  type CatalogueProductsQuery,
  type ProductStatus,
} from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { useDebounced } from '@/lib/use-debounced';
import { useNewDialog } from '@/lib/use-new-param';
import { ProductForm } from './ProductForm';
import { PublishReadyButton } from './PublishReadyButton';
import { notAvailable } from '@/features/admin-pos/pos-rules';
import { usePosConnected } from '@/features/admin-pos/use-pos-status';
import { PosStatusBar } from '@/features/admin-pos/PosStatusBar';
import { ProductStatusBadge } from './ProductStatusBadge';
import { PRODUCT_STATUS_NEXT, PRODUCT_STATUS_PALETTE } from './product-status';
import { useCategoryOptions } from './use-categories';

const STATUSES = Object.keys(PRODUCT_STATUS_NEXT) as ProductStatus[];
const ACCENT = '#ffc53d';
type Product = CatalogueProductsQuery['catalogueProducts']['edges'][number]['node'];
type View = 'grid' | 'table';

/** Every product in any status, newest first: status pills, search, category, grid or table. */
export function ProductList() {
  const t = useTranslations('catalogue');
  const tu = useTranslations('ui');
  const ts = useTranslations('enums.productStatus');
  const can = useCan();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [view, setView] = useState<View>('grid');
  const [creating, setCreating] = useNewDialog();
  const posConnected = usePosConnected();
  const categories = useCategoryOptions();
  const query = useDebounced(search.trim());
  const { data, error, refetch, fetchMore } = useQuery(CatalogueProductsDocument, {
    variables: {
      first: 24,
      search: query || undefined,
      status: (status || undefined) as ProductStatus | undefined,
      categoryId: categoryId || undefined,
    },
  });
  const list = data?.catalogueProducts;

  return (
    <Stack gap="5">
      <Flex justify="space-between" align="end" gap="4" wrap="wrap">
        <Stack gap="1">
          <Text
            fontSize="xs"
            fontWeight="bold"
            letterSpacing="0.14em"
            textTransform="uppercase"
            color="fg.muted"
          >
            {t('eyebrow')}
          </Text>
          <Text
            as="h1"
            fontSize={{ base: '2xl', md: '3xl' }}
            fontWeight="black"
            letterSpacing="-0.02em"
          >
            {t('title')}
          </Text>
        </Stack>
        <HStack gap="2" wrap="wrap">
          {can('catalogue.edit') ? <PublishReadyButton /> : null}
          {/* With the POS connected, products come from the POS: there is nothing to create here. */}
          {can('catalogue.edit') && !posConnected ? (
            <Button
              rounded="full"
              bg={ACCENT}
              color="gray.900"
              _hover={{ bg: '#ffd36b' }}
              px="5"
              onClick={() => setCreating(true)}
            >
              + {t('newProduct')}
            </Button>
          ) : null}
        </HStack>
      </Flex>
      <PosStatusBar />

      <HStack gap="2" wrap="wrap" role="group" aria-label={t('status')}>
        {[
          { key: '', label: t('allStatuses') },
          ...STATUSES.map((s) => ({ key: s, label: ts(s) })),
        ].map((tab) => {
          const on = status === tab.key;
          return (
            <Button
              key={tab.key || 'all'}
              size="sm"
              rounded="full"
              variant={on ? 'solid' : 'outline'}
              bg={on ? 'gray.900' : 'bg'}
              color={on ? 'white' : 'fg'}
              borderColor={on ? 'gray.900' : 'border'}
              _hover={on ? undefined : { borderColor: 'fg' }}
              aria-pressed={on}
              onClick={() => setStatus(tab.key)}
            >
              {tab.key ? (
                <Box
                  boxSize="2"
                  rounded="full"
                  bg={`${PRODUCT_STATUS_PALETTE[tab.key as ProductStatus]}.solid`}
                  aria-hidden="true"
                />
              ) : null}
              {tab.label}
            </Button>
          );
        })}
      </HStack>

      <Flex
        gap="3"
        wrap="wrap"
        align="center"
        bg="bg"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.muted"
        shadow="xs"
        p="4"
      >
        <InputGroup flex="1" minW={{ base: 'full', md: '72' }} startElement={<SearchIcon />}>
          <Input
            rounded="full"
            type="search"
            placeholder={t('searchPlaceholder')}
            aria-label={tu('search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>
        <FilterSelect
          label={t('category')}
          allLabel={t('allCategories')}
          value={categoryId}
          onChange={setCategoryId}
          options={categories.options}
        />
        <Group attached ms={{ md: 'auto' }} role="group" aria-label={t('view')}>
          {(['grid', 'table'] as const).map((v) => (
            <IconButton
              key={v}
              size="sm"
              variant={view === v ? 'solid' : 'outline'}
              aria-label={t(`viewAs.${v}`)}
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {v === 'grid' ? NAV_ICONS.categories : <ListIcon />}
            </IconButton>
          ))}
        </Group>
      </Flex>

      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={query || status || categoryId ? t('noMatch') : t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) =>
          view === 'grid' ? <ProductGrid products={nodes} /> : <ProductTable products={nodes} />
        }
      </PagedList>
      {creating && !posConnected ? (
        <ContentDialog
          open
          onClose={() => setCreating(false)}
          title={t('newProduct')}
          intro={t('newProductIntro')}
        >
          <ProductForm />
        </ContentDialog>
      ) : null}
    </Stack>
  );
}

/** Shared figures for one product row or card (stock is staff-only data). */
function useFacts(p: Product) {
  const active = p.variants.filter((v) => v.active);
  return {
    photo: p.colours.find((c) => c.photos[0])?.photos[0] ?? null,
    activeCount: active.length,
    units: active.reduce((n, v) => n + v.available, 0),
    low: active.some((v) => v.lowStock),
  };
}

function Price({ p }: { p: Product }) {
  return p.priceRange && p.priceRange.min !== p.priceRange.max ? (
    <>
      <Money amount={p.priceRange.min} /> – <Money amount={p.priceRange.max} />
    </>
  ) : (
    <Money amount={p.priceRange?.min ?? p.price} />
  );
}

function Swatches({ p }: { p: Product }) {
  const text = useLocalized();
  const shown = p.colours.slice(0, 6);
  return (
    <HStack gap="1">
      {shown.map((c) => (
        <Box
          key={c.id}
          boxSize="3.5"
          rounded="full"
          bg={c.hex}
          borderWidth="1px"
          borderColor="blackAlpha.300"
          title={text(c.name)}
        />
      ))}
      {p.colours.length > shown.length ? (
        <Text fontSize="xs" color="fg.muted">
          +{p.colours.length - shown.length}
        </Text>
      ) : null}
    </HStack>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  const href = useAdminHref();
  const text = useLocalized();
  const tp = useTranslations('pos');
  return (
    <SimpleGrid columns={{ base: 2, md: 3, xl: 4 }} gap={{ base: '3', md: '5' }}>
      {products.map((p) => (
        <ProductCard
          key={p.id}
          p={p}
          href={href(`/catalogue/${p.id}`)}
          name={text(p.name)}
          category={p.category ? text(p.category.name) : tp('noCategory')}
        />
      ))}
    </SimpleGrid>
  );
}

function ProductCard({
  p,
  href,
  name,
  category,
}: {
  p: Product;
  href: string;
  name: string;
  category: string;
}) {
  const t = useTranslations('catalogue');
  const f = useFacts(p);
  return (
    <LinkBox
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
      overflow="hidden"
      transition="transform 0.15s, box-shadow 0.15s"
      _hover={{ transform: 'translateY(-2px)', shadow: 'md' }}
      opacity={p.status === 'ARCHIVED' ? 0.7 : 1}
    >
      <Box position="relative">
        <AspectRatio ratio={1} bg="gray.100">
          {f.photo ? (
            <Image src={f.photo.thumbnailUrl} alt="" objectFit="cover" />
          ) : (
            <Box display="grid" placeItems="center" color="fg.subtle">
              <Stack align="center" gap="1">
                {NAV_ICONS.catalogue}
                <Text fontSize="xs">{t('noPhoto')}</Text>
              </Stack>
            </Box>
          )}
        </AspectRatio>
        <Box position="absolute" top="3" insetStart="3">
          <ProductStatusBadge status={p.status} />
        </Box>
        {f.low ? (
          <Box
            position="absolute"
            top="3"
            insetEnd="3"
            px="2"
            py="0.5"
            rounded="full"
            bg="orange.solid"
            color="white"
            fontSize="2xs"
            fontWeight="bold"
          >
            {t('lowStock')}
          </Box>
        ) : null}
      </Box>
      <Stack gap="1.5" p={{ base: '3', md: '4' }}>
        <Text
          fontSize="2xs"
          fontWeight="bold"
          letterSpacing="0.1em"
          textTransform="uppercase"
          color="fg.muted"
          truncate
        >
          {category}
        </Text>
        <PosTags p={p} />
        <LinkOverlay asChild fontWeight="bold" lineClamp={2}>
          <NextLink href={href}>{name}</NextLink>
        </LinkOverlay>
        <Text fontWeight="black" fontSize={{ base: 'sm', md: 'md' }}>
          <Price p={p} />
        </Text>
        <HStack justify="space-between" gap="2" wrap="wrap">
          <Swatches p={p} />
          <Text fontSize="xs" color="fg.muted">
            {t('inStockUnits', { n: formatCount(f.units) })}
          </Text>
        </HStack>
      </Stack>
    </LinkBox>
  );
}

function ProductTable({ products }: { products: Product[] }) {
  const t = useTranslations('catalogue');
  const tp = useTranslations('pos');
  const href = useAdminHref();
  const text = useLocalized();
  const head = {
    fontSize: '2xs',
    fontWeight: 'bold',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'fg.muted',
    py: '3',
  } as const;
  return (
    <Table.ScrollArea
      borderWidth="1px"
      borderColor="border.muted"
      rounded="2xl"
      bg="bg"
      shadow="xs"
    >
      <Table.Root size="md" interactive>
        <Table.Header bg="bg.subtle">
          <Table.Row>
            <Table.ColumnHeader {...head} w="16" ps="5">
              <VisuallyHidden>{t('photo')}</VisuallyHidden>
            </Table.ColumnHeader>
            <Table.ColumnHeader {...head}>{t('product')}</Table.ColumnHeader>
            <Table.ColumnHeader {...head}>{t('status')}</Table.ColumnHeader>
            <Table.ColumnHeader {...head}>{t('overviewColours')}</Table.ColumnHeader>
            <Table.ColumnHeader {...head} textAlign="end">
              {t('price')}
            </Table.ColumnHeader>
            <Table.ColumnHeader {...head} pe="5">
              {t('stock')}
            </Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {products.map((p) => (
            <TableRow
              key={p.id}
              p={p}
              href={href(`/catalogue/${p.id}`)}
              name={text(p.name)}
              category={p.category ? text(p.category.name) : tp('noCategory')}
            />
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

function TableRow({
  p,
  href,
  name,
  category,
}: {
  p: Product;
  href: string;
  name: string;
  category: string;
}) {
  const t = useTranslations('catalogue');
  const f = useFacts(p);
  return (
    <Table.Row>
      <Table.Cell ps="5">
        {f.photo ? (
          <Image
            src={f.photo.thumbnailUrl}
            alt=""
            boxSize="12"
            rounded="lg"
            objectFit="cover"
            bg="gray.100"
          />
        ) : (
          <Box boxSize="12" rounded="lg" bg="bg.muted" />
        )}
      </Table.Cell>
      <Table.Cell>
        <Stack gap="0">
          <Link asChild fontWeight="bold">
            <NextLink href={href}>{name}</NextLink>
          </Link>
          <Text fontSize="xs" color="fg.muted">
            {category}
          </Text>
          <PosTags p={p} />
        </Stack>
      </Table.Cell>
      <Table.Cell>
        <ProductStatusBadge status={p.status} />
      </Table.Cell>
      <Table.Cell>
        <Swatches p={p} />
      </Table.Cell>
      <Table.Cell textAlign="end" fontWeight="semibold" whiteSpace="nowrap">
        <Price p={p} />
      </Table.Cell>
      <Table.Cell pe="5">
        <Stack gap="0.5">
          <Text fontSize="sm">{t('variantCount', { count: f.activeCount })}</Text>
          <Text
            fontSize="xs"
            color={f.low ? 'orange.fg' : 'fg.muted'}
            fontWeight={f.low ? 'semibold' : 'normal'}
          >
            {f.low ? `${t('lowStock')} · ` : ''}
            {t('inStockUnits', { n: formatCount(f.units) })}
          </Text>
        </Stack>
      </Table.Cell>
    </Table.Row>
  );
}

const Svg = ({ d }: { d: string }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={d} />
  </svg>
);
const SearchIcon = () => <Svg d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />;
const ListIcon = () => <Svg d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />;

/** Where a product comes from (the POS code, or a design printed on a POS shirt) and if the POS has it off sale. */
function PosTags({ p }: { p: Product }) {
  const tp = useTranslations('pos');
  if (!p.pos && !p.printBase) return null;
  const offSale = notAvailable(p);
  return (
    <HStack gap="1" wrap="wrap">
      <Badge size="sm" colorPalette="purple" variant="subtle">
        {p.pos ? tp('code', { code: p.pos.code }) : tp('printedOn')}
      </Badge>
      {offSale ? (
        <Badge size="sm" colorPalette="orange" variant="subtle">
          {tp('offSaleShort')}
        </Badge>
      ) : null}
    </HStack>
  );
}
