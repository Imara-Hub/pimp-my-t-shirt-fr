import type { TabsListProps, TabsTriggerProps } from '@chakra-ui/react';

/** Tabs as a row of pills (dashboard pages): spread on `Tabs.List` and each `Tabs.Trigger`. */
export const PILL_TAB_LIST: TabsListProps = {
  gap: '1',
  p: '1',
  bg: 'bg',
  rounded: 'full',
  borderWidth: '1px',
  borderColor: 'border.muted',
  shadow: 'xs',
  w: 'fit-content',
  maxW: 'full',
  overflowX: 'auto',
};

export const PILL_TAB: Omit<TabsTriggerProps, 'value'> = {
  rounded: 'full',
  px: '4',
  h: '9',
  fontWeight: 'semibold',
  color: 'fg.muted',
  whiteSpace: 'nowrap',
  _hover: { bg: 'bg.muted' },
  _selected: { bg: 'gray.900', color: 'white', _hover: { bg: 'gray.900' } },
};
