/** Sideways lists (banners, photos, product rows) scroll by swipe without a visible scroll bar. */
export const NO_SCROLLBAR = {
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
} as const;
