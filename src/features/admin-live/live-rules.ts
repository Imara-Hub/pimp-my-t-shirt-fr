import type { LiveSessionStatus } from '@/graphql/generated/graphql';

/** A copy of the API's live session state machine (LIVE_SESSION_TRANSITIONS). The API decides. */
export const LIVE_NEXT: Readonly<Record<LiveSessionStatus, readonly LiveSessionStatus[]>> = {
  DRAFT: ['SCHEDULED', 'LIVE', 'ENDED'],
  SCHEDULED: ['DRAFT', 'LIVE', 'ENDED'],
  LIVE: ['ENDED'],
  ENDED: [],
};

export const LIVE_STATUSES: readonly LiveSessionStatus[] = ['DRAFT', 'SCHEDULED', 'LIVE', 'ENDED'];

export const LIVE_PALETTE: Record<LiveSessionStatus, string> = {
  DRAFT: 'gray',
  SCHEDULED: 'blue',
  LIVE: 'red',
  ENDED: 'purple',
};

/** Most products in one session (the API's MAX_LIVE_PRODUCTS). */
export const MAX_LIVE_PRODUCTS = 2;

/** The public link of a session, on this site (the storefront and dashboard share one origin). */
export const liveLinkUrl = (origin: string, code: string): string => `${origin}/l/${code}`;
