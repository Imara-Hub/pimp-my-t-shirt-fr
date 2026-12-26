/** Plain values only (no Chakra import): read by the shop layout, a server component. */

/** The shop pages' blues (see `html:has(#shop-top-bar)` below). */
const SHOP_BLUE = {
  50: '#eff6ff',
  100: '#dbeafe',
  200: '#bfdbfe',
  500: '#3b82f6',
  700: '#1d4ed8',
  800: '#1e40af',
  900: '#0b2a6b',
  950: '#071a45',
} as const;
const SHOP_SKY = {
  50: '#f0f9ff',
  100: '#e0f2fe',
  200: '#bae6fd',
  300: '#7dd3fc',
  400: '#38bdf8',
  500: '#0ea5e9',
  700: '#0369a1',
} as const;

/**
 * The shop is blue and white (the dashboard keeps black, white and yellow). Set on the shop's root
 * element with `colorPalette="brand"`: buttons, links and highlights take these blues through the
 * brand and accent colours. (On the element, not in globalCss: Chakra's token layer would win.)
 */
export const SHOP_COLOURS = {
  '--chakra-colors-brand-solid': SHOP_BLUE[700],
  '--chakra-colors-brand-contrast': 'white',
  '--chakra-colors-brand-fg': SHOP_BLUE[800],
  '--chakra-colors-brand-muted': SHOP_BLUE[100],
  '--chakra-colors-brand-subtle': SHOP_BLUE[50],
  '--chakra-colors-brand-emphasized': SHOP_BLUE[200],
  '--chakra-colors-brand-focus-ring': SHOP_BLUE[500],
  '--chakra-colors-accent-solid': SHOP_SKY[400],
  '--chakra-colors-accent-contrast': SHOP_BLUE[950],
  '--chakra-colors-accent-fg': SHOP_SKY[700],
  '--chakra-colors-accent-muted': SHOP_SKY[100],
  '--chakra-colors-accent-subtle': SHOP_SKY[50],
  '--chakra-colors-accent-emphasized': SHOP_SKY[200],
  '--chakra-colors-accent-focus-ring': SHOP_SKY[500],
  '--chakra-colors-accent-300': SHOP_SKY[300],
  '--chakra-colors-accent-400': SHOP_SKY[400],
} as const;
