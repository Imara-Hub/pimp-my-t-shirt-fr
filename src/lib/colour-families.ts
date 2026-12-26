import type { ColourFamily } from '@/graphql/generated/graphql';

/** The API's colour groups, in the order the dashboard and the shop filter list them. */
export const COLOUR_FAMILIES: readonly ColourFamily[] = [
  'BLACK',
  'WHITE',
  'GREY',
  'NAVY',
  'BLUE',
  'RED',
  'MAROON',
  'GREEN',
  'YELLOW',
  'ORANGE',
  'PINK',
  'PURPLE',
  'BROWN',
  'BEIGE',
  'MULTI',
];

/** A sample colour for each group's filter swatch (display only; products have their own hex). */
export const FAMILY_SWATCH: Record<ColourFamily, string> = {
  BLACK: '#111111',
  WHITE: '#ffffff',
  GREY: '#9e9e9e',
  NAVY: '#1a2a5a',
  BLUE: '#1e66d0',
  RED: '#c62828',
  MAROON: '#6d1b2b',
  GREEN: '#2e7d32',
  YELLOW: '#f9c80e',
  ORANGE: '#ef6c00',
  PINK: '#f06292',
  PURPLE: '#6a1b9a',
  BROWN: '#6d4c41',
  BEIGE: '#e8dcc4',
  MULTI: 'conic-gradient(#c62828, #f9c80e, #2e7d32, #1e66d0, #6a1b9a, #c62828)',
};
