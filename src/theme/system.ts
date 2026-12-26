import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

/**
 * The shop's design system: a clean black-and-white store look (the products bring the colour) with
 * one warm accent, the yellow of the shop's logo. Change the `brand` or `accent` scale here and
 * everything follows (`colorPalette="brand"` is the default).
 */
const config = defineConfig({
  theme: {
    tokens: {
      colors: {
        brand: {
          50: { value: '#f7f7f7' },
          100: { value: '#ececec' },
          200: { value: '#d6d6d6' },
          300: { value: '#b3b3b3' },
          400: { value: '#8a8a8a' },
          500: { value: '#5e5e5e' },
          600: { value: '#3d3d3d' },
          700: { value: '#2a2a2a' },
          800: { value: '#1c1c1c' },
          900: { value: '#111111' },
          950: { value: '#080808' },
        },
        accent: {
          50: { value: '#fff9e6' },
          100: { value: '#fff0bf' },
          200: { value: '#ffe38a' },
          300: { value: '#ffd65a' },
          400: { value: '#ffc53d' },
          500: { value: '#f5b000' },
          600: { value: '#cc8f00' },
          700: { value: '#a36f00' },
          800: { value: '#7a5300' },
          900: { value: '#523700' },
          950: { value: '#2e1f00' },
        },
      },
      fonts: {
        heading: {
          value:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
        body: {
          value:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
      },
    },
    semanticTokens: {
      colors: {
        brand: {
          solid: { value: { _light: '{colors.brand.900}', _dark: '{colors.brand.50}' } },
          contrast: { value: { _light: 'white', _dark: '{colors.brand.900}' } },
          fg: { value: { _light: '{colors.brand.900}', _dark: '{colors.brand.50}' } },
          muted: { value: { _light: '{colors.brand.100}', _dark: '{colors.brand.800}' } },
          subtle: { value: { _light: '{colors.brand.50}', _dark: '{colors.brand.900}' } },
          emphasized: { value: { _light: '{colors.brand.200}', _dark: '{colors.brand.700}' } },
          focusRing: { value: '{colors.brand.500}' },
        },
        accent: {
          solid: { value: '{colors.accent.400}' },
          contrast: { value: '{colors.brand.900}' },
          fg: { value: { _light: '{colors.accent.700}', _dark: '{colors.accent.300}' } },
          muted: { value: { _light: '{colors.accent.100}', _dark: '{colors.accent.900}' } },
          subtle: { value: { _light: '{colors.accent.50}', _dark: '{colors.accent.950}' } },
          emphasized: { value: { _light: '{colors.accent.200}', _dark: '{colors.accent.800}' } },
          focusRing: { value: '{colors.accent.500}' },
        },
        /** A sale price. */
        sale: { value: { _light: '{colors.red.600}', _dark: '{colors.red.400}' } },
      },
    },
    slotRecipes: {
      // Tables: quiet small-caps headings on a soft band, roomier rows.
      table: {
        slots: ['root', 'header', 'body', 'row', 'columnHeader', 'cell', 'footer', 'caption'],
        base: {
          header: { bg: 'bg.subtle' },
          footer: { bg: 'bg.subtle', fontWeight: 'bold' },
          columnHeader: {
            fontSize: '2xs',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'fg.muted',
            whiteSpace: 'nowrap',
          },
          row: { transition: 'background-color 0.15s' },
        },
      },
      // Every dropdown (dashboard and shop): rounded, a firm hover edge, the yellow focus ring.
      nativeSelect: {
        slots: ['root', 'field', 'indicator'],
        base: {
          field: {
            rounded: 'xl',
            bg: 'bg',
            fontWeight: 'medium',
            cursor: 'pointer',
            transition: 'border-color 0.15s, box-shadow 0.15s',
            _hover: { borderColor: 'fg.muted' },
            _focusVisible: {
              borderColor: 'fg',
              // The accent colour: yellow in the dashboard, blue on the shop pages.
              boxShadow:
                '0 0 0 3px color-mix(in srgb, var(--chakra-colors-accent-400) 45%, transparent)',
              outline: 'none',
            },
            _disabled: { cursor: 'not-allowed' },
          },
          indicator: { color: 'fg.muted' },
        },
      },
    },
  },
  globalCss: {
    'html, body': { colorPalette: 'brand' },
    // Shop pages: the page scroller tells the glass top bar when the buyer scrolled, and which
    // way (scroll-state queries); focused fields never land under the bar.
    'html:has(#shop-top-bar)': {
      containerType: 'scroll-state',
      containerName: 'shop-root',
      scrollPaddingTop: '6rem',
    },
  },
});

export const system = createSystem(defaultConfig, config);
