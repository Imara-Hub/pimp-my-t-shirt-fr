import type { BannerFieldsFragment } from '@/graphql/generated/graphql';

export type BannerState = 'SHOWING' | 'OFF' | 'SCHEDULED' | 'ENDED';

/** Why a banner is or is not on the storefront now (the API's `showing`, explained). */
export function bannerState(
  b: Pick<BannerFieldsFragment, 'showing' | 'active' | 'startsAt' | 'endsAt'>,
  now = new Date(),
): BannerState {
  if (b.showing) return 'SHOWING';
  if (!b.active) return 'OFF';
  if (b.startsAt && new Date(b.startsAt) > now) return 'SCHEDULED';
  return 'ENDED';
}

export const BANNER_PALETTE: Record<BannerState, string> = {
  SHOWING: 'green',
  OFF: 'gray',
  SCHEDULED: 'blue',
  ENDED: 'orange',
};
