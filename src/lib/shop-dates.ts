/** The shop's time zone: Africa/Dar_es_Salaam is UTC+3 all year (no summer time). */
const SHOP_OFFSET = '+03:00';

/** `2026-12-23` (a date picked in the dashboard) -> the moment that shop day starts, in UTC. */
export function shopDayStart(date: string): string {
  return new Date(`${date}T00:00:00${SHOP_OFFSET}`).toISOString();
}

/** The moment after the shop day ends (the next day's start), for "placed before". */
export function shopDayEnd(date: string): string {
  const start = new Date(`${date}T00:00:00${SHOP_OFFSET}`);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000).toISOString();
}
