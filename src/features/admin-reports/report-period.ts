import { addDays, shopToday } from '@/lib/shop-dates';

/** The most days in one report (the API's limit). */
export const MAX_REPORT_DAYS = 366;

/** What the screen shows: the first and the last day, both included. */
export interface PickedPeriod {
  from: string;
  last: string;
}

/** The last 30 shop days, today included. */
export const defaultPeriod = (now?: Date): PickedPeriod => {
  const today = shopToday(now);
  return { from: addDays(today, -29), last: today };
};

/** The API's period: `to` is the day after the last one (exclusive). */
export const periodInput = (p: PickedPeriod) => ({ from: p.from, to: addDays(p.last, 1) });

/** Why a picked period cannot be asked for, or null when it is fine. */
export function periodProblem(p: PickedPeriod): 'MISSING' | 'ORDER' | 'TOO_LONG' | null {
  if (!p.from || !p.last) return 'MISSING';
  if (p.last < p.from) return 'ORDER';
  const days =
    (Date.parse(`${p.last}T00:00:00Z`) - Date.parse(`${p.from}T00:00:00Z`)) / 86_400_000 + 1;
  return days > MAX_REPORT_DAYS ? 'TOO_LONG' : null;
}
