/** The slide index `i` lands on, going round: after the last comes the first, before the first the last. */
export function wrapIndex(i: number, count: number): number {
  if (count <= 0) return 0;
  return ((i % count) + count) % count;
}

/** The slide that fills most of the track at this scroll position (slides are one track wide). */
export function nearestSlide(scrollLeft: number, slideWidth: number, count: number): number {
  if (count <= 0 || slideWidth <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(scrollLeft / slideWidth)));
}
