/**
 * For browsers without scroll-state queries: whether the page at `y` counts as scrolled (the top
 * bar then gets its deeper shadow). Overscroll above the top (iPhone bounce) counts as the top.
 */
export const isScrolled = (y: number): boolean => y > 0;
