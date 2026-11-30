/**
 * What an event costs, and what the store calls it.
 *
 * Decided 2026-11-30 (replacing 2026-11-15's "free up to 50, $9.99–$24.99"):
 *
 *   up to 25 guests, a finite roll   free
 *   up to 50 guests, any roll        $9.99   left_small
 *   up to 100 guests, any roll       $29.99  left_medium
 *   up to 150 guests, any roll       $39.99  left_large
 *   up to 200 guests, any roll       $49.99  left_unlimited
 *
 * The unlimited roll needs a purchase in any group, so a group of up to 25 on
 * the unlimited roll buys `left_small`.
 *
 * A display mirror: `create_event()` decides whether an event needs a purchase
 * (`free_max_members()`, and `roll_size is null`), and
 * `public.unlock_max_members()` is the authority on the product ids and the
 * group each one covers. A modified client that skipped the purchase, or bought
 * a smaller tier than its group needs, is refused by the RPC.
 *
 * **The mirror follows the server and the store** (2026-11-30): the version
 * before this one had the free limit and the prices built in, so it showed
 * "$14.99" on a button that charged $29.99 and offered a 40-guest event as
 * free the day the prices changed. `loadPricing()` reads the price list's
 * shape from `pricing()` and the amounts from the store; what is written
 * below is only what shows until both have answered, or when they cannot.
 * Screens read it through `usePricing()` and hand it to the functions here,
 * so they redraw when it arrives.
 */

import { useSyncExternalStore } from 'react';

import { t } from '@/i18n';

import type { RollSize } from './roll';
import { getSupabase, isSupabaseConfigured } from './supabase';

export type EventTier = {
  /** The App Store / Play consumable. Same id in both stores. */
  productId: string;
  /** The largest group it covers. Mirrors `public.unlock_max_members()`. */
  maxMembers: number;
  /** List price in units of $10, for upgrades. Mirrors `public.tier_level()`. */
  level: number;
  /** Display price: the store's own once known. Never charged from here. */
  price: string;
};

export type Pricing = {
  /** The largest group that costs nothing. Mirrors `public.free_max_members()`. */
  freeMaxMembers: number;
  /** Everything for sale, smallest first. */
  tiers: readonly EventTier[];
  /** The discounts a creator's code can carry, in percent. */
  discounts: readonly number[];
  /** The store's localised prices by product id, for what it has answered. */
  storePrices: Readonly<Record<string, string>>;
};

/** A creator's code a host may use today, as `check_creator_code()` answers. */
export type CreatorCode = {
  code: string;
  /** 0 when the code only says who sent the host. */
  discountPercent: number;
};

/**
 * Until the server and the store have answered. Each tier is a *consumable*:
 * one purchase pays for one event.
 *
 * Do not rename an id once it has shipped — receipts bought under it would be
 * stranded.
 */
const FALLBACK: Pricing = {
  freeMaxMembers: 25,
  tiers: [
    { productId: 'left_small', maxMembers: 50, level: 1, price: '$9.99' },
    { productId: 'left_medium', maxMembers: 100, level: 3, price: '$29.99' },
    { productId: 'left_large', maxMembers: 150, level: 4, price: '$39.99' },
    { productId: 'left_unlimited', maxMembers: 200, level: 5, price: '$49.99' },
  ],
  discounts: [25],
  storePrices: {},
};

let current: Pricing = FALLBACK;
const listeners = new Set<() => void>();

function publish(next: Pricing) {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The price list as last read. Outside a component; screens use `usePricing()`. */
export function getPricing(): Pricing {
  return current;
}

/** The price list, redrawing the caller when the server or the store answers. */
export function usePricing(): Pricing {
  return useSyncExternalStore(subscribe, getPricing, getPricing);
}

/** An upgrade's product id: the difference between two tiers, in dollars. */
function upgradeProductId(levels: number): string {
  return `left_upgrade_${10 * levels}`;
}

/** A tier's product at a creator's discount. Mirrors `public.discount_product()`. */
function discountProductId(productId: string, percent: number): string {
  return `${productId}_c${percent}`;
}

/** What shows for an upgrade the store has not priced: "$19.99" for two levels. */
function upgradeFallbackPrice(levels: number): string {
  return `$${10 * levels - 1}.99`;
}

type PricingRow = { product?: unknown; max_members?: unknown; level?: unknown };

/** `pricing()`'s answer as tiers, or null when it is not the shape expected. */
function parseTiers(value: unknown, prices: Pricing['storePrices']): EventTier[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;

  const tiers: EventTier[] = [];
  for (const row of value as PricingRow[]) {
    if (
      typeof row?.product !== 'string' ||
      typeof row.max_members !== 'number' ||
      typeof row.level !== 'number'
    ) {
      return null;
    }
    const known = FALLBACK.tiers.find((tier) => tier.productId === row.product);
    tiers.push({
      productId: row.product,
      maxMembers: row.max_members,
      level: row.level,
      price: prices[row.product] ?? known?.price ?? '',
    });
  }
  return tiers.sort((a, b) => a.maxMembers - b.maxMembers);
}

let loading: Promise<void> | null = null;

/**
 * Read the price list: its shape from the server, the amounts from the store.
 *
 * Best effort and safe to call often (05.1 calls it on every visit): either
 * half may fail — no session, an older server, Expo Go without a store — and
 * what was known before stays. Concurrent calls share one read.
 */
export function loadPricing(): Promise<void> {
  loading ??= (async () => {
    try {
      let next = current;

      if (isSupabaseConfigured()) {
        // Not in the generated types until they are regenerated; the answer is
        // checked by shape either way.
        const client = getSupabase() as unknown as {
          rpc: (fn: string) => PromiseLike<{ data: unknown; error: unknown }>;
        };
        const { data, error } = await client.rpc('pricing');
        const answer = data as {
          free_max_members?: unknown;
          tiers?: unknown;
          discounts?: unknown;
        } | null;

        if (!error && answer && typeof answer.free_max_members === 'number') {
          const tiers = parseTiers(answer.tiers, next.storePrices);
          const discounts = Array.isArray(answer.discounts)
            ? answer.discounts.filter((d): d is number => typeof d === 'number')
            : next.discounts;
          if (tiers) {
            next = { ...next, freeMaxMembers: answer.free_max_members, tiers, discounts };
          }
        }
      }

      /*
        The store's own prices, localised: every tier and every upgrade between
        two of them. Required lazily — lib/purchases.ts imports lib/events.ts,
        and nothing here should pull the store SDK in at import time.
      */
      const ids = new Set(next.tiers.map((tier) => tier.productId));
      for (const tier of next.tiers) {
        for (const percent of next.discounts) ids.add(discountProductId(tier.productId, percent));
      }
      for (const from of next.tiers) {
        for (const to of next.tiers) {
          if (to.level > from.level) ids.add(upgradeProductId(to.level - from.level));
        }
      }

      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getStorePrices } = require('./purchases') as typeof import('./purchases');
      const storePrices = await getStorePrices([...ids]).catch(() => null);

      if (storePrices && Object.keys(storePrices).length > 0) {
        const merged = { ...next.storePrices, ...storePrices };
        next = {
          ...next,
          storePrices: merged,
          tiers: next.tiers.map((tier) => ({
            ...tier,
            price: merged[tier.productId] ?? tier.price,
          })),
        };
      }

      if (next !== current) publish(next);
    } catch {
      // What was known before stays.
    } finally {
      loading = null;
    }
  })();

  return loading;
}

/**
 * The purchase this event needs, or null when it is free.
 *
 * The smallest tier that covers the group — which is why a small group on the
 * unlimited roll pays the smallest tier, and a large one pays the same
 * whatever its roll.
 */
export function tierFor(
  maxMembers: number,
  rollSize: RollSize,
  pricing: Pricing = current
): EventTier | null {
  if (rollSize !== null && maxMembers <= pricing.freeMaxMembers) return null;
  const { tiers } = pricing;
  return tiers.find((tier) => tier.maxMembers >= maxMembers) ?? tiers[tiers.length - 1];
}

/**
 * A tier as a creator's code sells it: the discounted product, at the store's
 * own price for it. The tier itself when the code carries no discount.
 *
 * Until the store has answered, the price shown is the list price less the
 * discount; the store rounds its own to a price point.
 */
export function discountedTier(
  tier: EventTier,
  code: CreatorCode | null | undefined,
  pricing: Pricing = current
): EventTier {
  const percent = code?.discountPercent ?? 0;
  if (percent <= 0) return tier;

  const productId = discountProductId(tier.productId, percent);
  const list = 10 * tier.level - 0.01;
  return {
    ...tier,
    productId,
    price: pricing.storePrices[productId] ?? `$${(list * (1 - percent / 100)).toFixed(2)}`,
  };
}

/**
 * Ask the server whether a creator's code can be used today. Null when it
 * cannot — unknown, switched off or past its end all look the same. Throws
 * only when the question could not be asked.
 */
export async function checkCreatorCode(code: string): Promise<CreatorCode | null> {
  // Not in the generated types until they are regenerated.
  const client = getSupabase() as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>
    ) => PromiseLike<{ data: unknown; error: unknown }>;
  };
  const { data, error } = await client.rpc('check_creator_code', { p_code: code });
  if (error) throw error;

  const row = (Array.isArray(data) ? data[0] : data) as
    | { code?: unknown; discount_percent?: unknown }
    | null
    | undefined;
  if (!row || typeof row.code !== 'string') return null;

  return {
    code: row.code,
    discountPercent: typeof row.discount_percent === 'number' ? row.discount_percent : 0,
  };
}

/** The tier a product id names, or null — for ids the server hands back (`event_plan_quote()`). */
export function tierOfProduct(
  productId: string | null | undefined,
  pricing: Pricing = current
): EventTier | null {
  return pricing.tiers.find((tier) => tier.productId === productId) ?? null;
}

/** Something the store sells for an event that already exists. */
export type PlanPurchase = {
  productId: string;
  /** Display price. Never charged from here — the store's own price is. */
  price: string;
};

/**
 * What a host buys to take an event from the tier it has unlocked to the tier
 * a new plan needs — null when the plan is already covered.
 *
 * Mirrors `public.upgrade_product()`: a free event (`currentTier` null) buys
 * the needed tier's own product; a paid one buys the difference between the
 * two list prices, `left_upgrade_10` / `_20` / `_30` / `_40`. A display mirror
 * like everything here — `set_event_plan()` decides, and `getPlanQuote()`
 * asks the server which product it will accept.
 */
export function upgradeFor(
  currentTier: EventTier | null,
  neededTier: EventTier,
  pricing: Pricing = current
): PlanPurchase | null {
  if (!currentTier) return { productId: neededTier.productId, price: neededTier.price };

  const levels = neededTier.level - currentTier.level;
  if (levels <= 0) return null;

  const productId = upgradeProductId(levels);
  return { productId, price: pricing.storePrices[productId] ?? upgradeFallbackPrice(levels) };
}

/** The display price of anything the store sells here, or null for an unknown id. */
export function priceOfProduct(productId: string, pricing: Pricing = current): string | null {
  return pricing.storePrices[productId] ?? tierOfProduct(productId, pricing)?.price ?? null;
}

/** The paid CTA. Names the price: a button that opens a store sheet must. */
export function ctaLabel(tier: EventTier): string {
  return t('onboarding.ctaPaid', { price: tier.price });
}
