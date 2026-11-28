/**
 * What an event costs, and what the store calls it.
 *
 * Decided 2026-11-15 (replacing "free up to 100, one SKU"):
 *
 *   up to 50 guests, a finite roll       free
 *   up to 50 guests, the unlimited roll  $9.99   left_small
 *   up to 100 guests, any roll           $14.99  left_medium
 *   up to 150 guests, any roll           $19.99  left_large
 *   up to 200 guests, any roll           $24.99  left_unlimited
 *
 * A display mirror: `create_event()` decides whether an event needs a purchase
 * (`free_max_members()`, and `roll_size is null`), and
 * `public.unlock_max_members()` is the authority on the product ids and the
 * group each one covers. A modified client that skipped the purchase, or bought
 * a smaller tier than its group needs, is refused by the RPC.
 */

import { t } from '@/i18n';

import type { RollSize } from './roll';

/** The largest group that costs nothing. Mirrors `public.free_max_members()`. */
export const FREE_MAX_MEMBERS = 50;

export type EventTier = {
  /** The App Store / Play consumable. Same id in both stores. */
  productId: string;
  /** The largest group it covers. Mirrors `public.unlock_max_members()`. */
  maxMembers: number;
  /** Display price. Never charged from here — the store's own price is. */
  price: string;
};

/**
 * Everything for sale, smallest first. Each is a *consumable*: one purchase
 * pays for one event.
 *
 * Do not rename an id once it has shipped — receipts bought under it would be
 * stranded.
 */
export const TIERS: readonly EventTier[] = [
  { productId: 'left_small', maxMembers: 50, price: '$9.99' },
  { productId: 'left_medium', maxMembers: 100, price: '$14.99' },
  { productId: 'left_large', maxMembers: 150, price: '$19.99' },
  { productId: 'left_unlimited', maxMembers: 200, price: '$24.99' },
];

/**
 * The purchase this event needs, or null when it is free.
 *
 * The smallest tier that covers the group — which is why a small group only
 * ever pays for the unlimited roll, and a large one pays the same whatever its
 * roll.
 */
export function tierFor(maxMembers: number, rollSize: RollSize): EventTier | null {
  if (rollSize !== null && maxMembers <= FREE_MAX_MEMBERS) return null;
  return TIERS.find((tier) => tier.maxMembers >= maxMembers) ?? TIERS[TIERS.length - 1];
}

/** The tier a product id names, or null — for ids the server hands back (`event_plan_quote()`). */
export function tierOfProduct(productId: string | null | undefined): EventTier | null {
  return TIERS.find((tier) => tier.productId === productId) ?? null;
}

/** Something the store sells for an event that already exists. */
export type PlanPurchase = {
  productId: string;
  /** Display price. Never charged from here — the store's own price is. */
  price: string;
};

/**
 * The upgrade consumables: the difference between two paid tiers, one, two or
 * three tiers up. Mirrors `public.upgrade_tier_steps()`.
 *
 * The display prices are the tier prices' differences as the stores round
 * them; the amounts themselves are set in the stores.
 */
export const UPGRADES: readonly PlanPurchase[] = [
  { productId: 'left_upgrade_5', price: '$4.99' },
  { productId: 'left_upgrade_10', price: '$9.99' },
  { productId: 'left_upgrade_15', price: '$14.99' },
];

/**
 * What a host buys to take an event from the tier it has unlocked to the tier
 * a new plan needs — null when the plan is already covered.
 *
 * Mirrors `public.upgrade_product()`: a free event (`currentTier` null) buys
 * the needed tier's own product; a paid one buys the difference. A display
 * mirror like everything here — `set_event_plan()` decides, and
 * `getPlanQuote()` asks the server which product it will accept.
 */
export function upgradeFor(currentTier: EventTier | null, neededTier: EventTier): PlanPurchase | null {
  if (!currentTier) return { productId: neededTier.productId, price: neededTier.price };

  const steps = TIERS.indexOf(neededTier) - TIERS.indexOf(currentTier);
  if (steps <= 0) return null;

  return UPGRADES[steps - 1] ?? null;
}

/** The display price of anything the store sells here, or null for an unknown id. */
export function priceOfProduct(productId: string): string | null {
  return (
    tierOfProduct(productId)?.price ??
    UPGRADES.find((upgrade) => upgrade.productId === productId)?.price ??
    null
  );
}

/** The paid CTA. Names the price: a button that opens a store sheet must. */
export function ctaLabel(tier: EventTier): string {
  return t('onboarding.ctaPaid', { price: tier.price });
}
