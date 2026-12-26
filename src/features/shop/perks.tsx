import { getTranslations } from 'next-intl/server';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { TruckIcon } from './Icons';
import type { Perk } from './ProductView';
import { getShopLayout } from './server';
import { StoreIcon } from './SocialIcons';

/**
 * Free delivery from an amount and shop pickup, only when the dashboard has them on (footer and
 * product page).
 */
export async function deliveryPerks(locale: string): Promise<Perk[]> {
  const [{ shop, deliveryOptions }, t] = await Promise.all([
    getShopLayout(),
    getTranslations('shop.footer'),
  ]);
  const freeFrom = deliveryOptions.freeDeliveryMinAmount;
  const perks: Perk[] = [];
  if (freeFrom !== null && freeFrom !== undefined) {
    perks.push({
      icon: <TruckIcon />,
      title: t('perkDelivery'),
      text: t('perkDeliveryText', { amount: formatTzs(freeFrom) }),
    });
  }
  if (deliveryOptions.pickup.enabled && pickText(shop.pickupAddress, locale)) {
    perks.push({ icon: <StoreIcon />, title: t('perkPickup'), text: t('perkPickupText') });
  }
  return perks;
}
