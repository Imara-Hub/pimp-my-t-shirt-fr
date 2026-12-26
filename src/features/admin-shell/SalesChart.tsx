'use client';

import { Box, HStack, Stack, Text, VisuallyHidden } from '@chakra-ui/react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { formatTzs } from '@/lib/money';

export interface DaySales {
  /** Shop day, `2026-12-23`. */
  day: string;
  sales: number;
  orders: number;
}

/** Short day label in the shop's language: `23 Des`. */
function dayLabel(day: string, locale: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale === 'sw' ? 'sw-TZ' : 'en-GB', {
    timeZone: 'UTC',
    ...opts,
  }).format(new Date(`${day}T00:00:00Z`));
}

/**
 * Sales per shop day as one-series bars (amounts straight from the API). Hover or focus a day
 * for its figures; a hidden table carries the same numbers for screen readers.
 */
export function SalesChart({ days, today }: { days: DaySales[]; today: string }) {
  const t = useTranslations('admin.home');
  const locale = useLocale();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.sales));
  const shown = active === null ? null : days[active];

  return (
    <Stack gap="3">
      <Box h="5" fontSize="sm" color="fg.muted" aria-hidden="true">
        {shown ? (
          <HStack gap="2">
            <Text as="span" fontWeight="semibold" color="fg">
              {dayLabel(shown.day, locale, { weekday: 'short', day: 'numeric', month: 'short' })}
            </Text>
            <Text as="span">·</Text>
            <Text as="span" color="fg" fontWeight="semibold">
              {formatTzs(shown.sales)}
            </Text>
            <Text as="span">· {t('chartOrders', { n: shown.orders })}</Text>
          </HStack>
        ) : (
          t('chartHint')
        )}
      </Box>
      <Box position="relative" h="48" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <Box
            key={f}
            position="absolute"
            insetX="0"
            bottom={`${f * 100}%`}
            borderTopWidth="1px"
            borderColor="border.muted"
            borderStyle="dashed"
          />
        ))}
        <HStack position="absolute" inset="0" align="end" gap="2px">
          {days.map((d, i) => {
            const isToday = d.day === today;
            const dim = active !== null && active !== i;
            return (
              <Box
                key={d.day}
                flex="1"
                h="full"
                display="flex"
                alignItems="flex-end"
                cursor="default"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
              >
                <Box
                  w="full"
                  maxW="9"
                  mx="auto"
                  h={`${Math.max(d.sales > 0 ? 2 : 0.5, (d.sales / max) * 100)}%`}
                  roundedTop="4px"
                  bg={isToday ? '#f5b000' : 'gray.800'}
                  _dark={{ bg: isToday ? '#ffc53d' : 'gray.300' }}
                  opacity={dim ? 0.35 : 1}
                  transition="opacity 0.15s, height 0.4s"
                />
              </Box>
            );
          })}
        </HStack>
      </Box>
      <HStack gap="2px" aria-hidden="true">
        {days.map((d, i) => (
          <Text
            key={d.day}
            flex="1"
            textAlign="center"
            fontSize="2xs"
            color={d.day === today ? 'fg' : 'fg.muted'}
            fontWeight={d.day === today ? 'bold' : 'normal'}
          >
            {i % 2 === days.length % 2 || d.day === today
              ? dayLabel(d.day, locale, { day: 'numeric' })
              : ''}
          </Text>
        ))}
      </HStack>
      <VisuallyHidden>
        <table>
          <caption>{t('salesChart')}</caption>
          <thead>
            <tr>
              <th>{t('chartDay')}</th>
              <th>{t('todaySales')}</th>
              <th>{t('todayOrders')}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td>{dayLabel(d.day, locale, { day: 'numeric', month: 'long' })}</td>
                <td>{formatTzs(d.sales)}</td>
                <td>{d.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </Stack>
  );
}
