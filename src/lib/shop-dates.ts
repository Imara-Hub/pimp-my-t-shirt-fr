/** The shop's time zone: Africa/Dar_es_Salaam is UTC+3 all year (no summer time). */
const SHOP_OFFSET = '+03:00';

/** `2026-12-23` (a date picked in the dashboard) -> the moment that shop day starts, in UTC. */
export function shopDayStart(date: string): string {
  return new Date(`${date}T00:00:00${SHOP_OFFSET}`).toISOString();
}

/** `2026-12-23T18:30` (a date-and-time input, shop time) -> that moment in UTC; '' -> null. */
export function shopDateTimeToIso(local: string): string | null {
  if (!local) return null;
  const at = new Date(`${local}:00${SHOP_OFFSET}`);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

/** A moment -> the value of a date-and-time input in shop time (`2026-12-23T18:30`); null -> ''. */
export function isoToShopDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const shifted = new Date(new Date(iso).getTime() + 3 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

/** The moment after the shop day ends (the next day's start), for "placed before". */
export function shopDayEnd(date: string): string {
  const start = new Date(`${date}T00:00:00${SHOP_OFFSET}`);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000).toISOString();
}
