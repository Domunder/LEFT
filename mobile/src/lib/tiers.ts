/**
 * What an event costs, and what the store calls it.
 *
 * Decided 2026-12-01 (the third list; the second never reached production):
 * the group has a price, and the unlimited roll is an add-on of $9.99 on any
 * group.
 *
 *   guests        finite roll            with the unlimited roll
 *   up to 25      free                   $9.99   left_roll
 *   up to 50      $9.99   left_50        $19.99  left_small
 *   up to 100     $19.99  left_100       $29.99  left_medium
 *   up to 150     $39.99  left_150       $49.99  left_large
 *   up to 200     $59.99  left_200       $69.99  left_unlimited
 *   "unlimited"   $89.99  left_500       $99.99  left_500_roll
 *
 * "Unlimited guests" is a group of 500 (`max_event_members()`), a fair-use
 * ceiling. A store cannot sell a tier plus an add-on in one sheet, so every
 * combination is a product of its own; the four ids of the first list are the
 * combinations with the unlimited roll, which is what a released app buys them
 * for.
 *
 * Everything is counted in **levels of $10 of list price**: a plan needs its
 * group's level plus one for the unlimited roll, and an upgrade
 * (`left_upgrade_10` … `_90`) is the difference between two levels.
 *
 * A display mirror: `create_event()` and `set_event_plan()` decide what needs
 * a purchase (`public.plan_level()`), and `public.product_level()` what a
 * product is worth. A modified client that skipped the purchase, or bought a
 * cheaper product than its plan needs, is refused by the server.
 *
 * **The mirror follows the server and the store**: `loadPricing()` reads the
 * price list's shape from `pricing()` and the amounts from the store; what is
 * written below is only what shows until both have answered, or when they
 * cannot. Screens read it through `usePricing()` and hand it to the functions
 * here, so they redraw when it arrives.
 */

import { useSyncExternalStore } from 'react';

import { t } from '@/i18n';

import type { RollSize } from './roll';
import { getSupabase, isSupabaseConfigured } from './supabase';

/** A paid group size and its two products. */
export type GroupTier = {
  /** The largest group it covers. */
  maxMembers: number;
  /** The group's list price in units of $10. Mirrors `public.group_level()`. */
  level: number;
  /** The consumable for this group on a finite roll. Same id in both stores. */
  productId: string;
  /** The consumable for this group with the unlimited roll. */
  rollProductId: string;
};

/**
 * What one plan (a group and a roll) is sold as. Named "tier" from when a
 * plan was only a group size; callers buy `productId` and show `price`.
 */
export type EventTier = {
  productId: string;
  /** The largest group it covers. Mirrors `public.unlock_max_members()`. */
  maxMembers: number;
  /** List price in units of $10. Mirrors `public.product_level()`. */
  level: number;
  /** Display price: the store's own once known. Never charged from here. */
  price: string;
};

export type Pricing = {
  /** The largest group that costs nothing. Mirrors `public.free_max_members()`. */
  freeMaxMembers: number;
  /** The paid groups, smallest first. The last one is "unlimited guests". */
  tiers: readonly GroupTier[];
  /** The unlimited roll: its product in a free group, and what it adds anywhere. */
  roll: { productId: string; level: number };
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
 * Until the server and the store have answered. Each product is a
 * *consumable*: one purchase pays for one event.
 *
 * Do not rename an id once it has shipped — receipts bought under it would be
 * stranded.
 */
const FALLBACK: Pricing = {
  freeMaxMembers: 25,
  tiers: [
    { maxMembers: 50, level: 1, productId: 'left_50', rollProductId: 'left_small' },
    { maxMembers: 100, level: 2, productId: 'left_100', rollProductId: 'left_medium' },
    { maxMembers: 150, level: 4, productId: 'left_150', rollProductId: 'left_large' },
    { maxMembers: 200, level: 6, productId: 'left_200', rollProductId: 'left_unlimited' },
    { maxMembers: 500, level: 9, productId: 'left_500', rollProductId: 'left_500_roll' },
  ],
  roll: { productId: 'left_roll', level: 1 },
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

/** What shows for anything the store has not priced: "$19.99" for two levels. */
function levelPrice(levels: number): string {
  return `$${10 * levels - 1}.99`;
}

type PricingRow = {
  max_members?: unknown;
  level?: unknown;
  product?: unknown;
  roll_product?: unknown;
};

/** `pricing()`'s tiers, or null when they are not the shape expected. */
function parseTiers(value: unknown): GroupTier[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;

  const tiers: GroupTier[] = [];
  for (const row of value as PricingRow[]) {
    if (
      typeof row?.max_members !== 'number' ||
      typeof row.level !== 'number' ||
      typeof row.product !== 'string' ||
      typeof row.roll_product !== 'string'
    ) {
      return null;
    }
    tiers.push({
      maxMembers: row.max_members,
      level: row.level,
      productId: row.product,
      rollProductId: row.roll_product,
    });
  }
  return tiers.sort((a, b) => a.maxMembers - b.maxMembers);
}

/** `pricing()`'s roll, or null when it is not the shape expected. */
function parseRoll(value: unknown): Pricing['roll'] | null {
  const row = value as { product?: unknown; level?: unknown } | null;
  if (typeof row?.product !== 'string' || typeof row.level !== 'number') return null;
  return { productId: row.product, level: row.level };
}

/** Every plan the list sells, as products with their level. */
function allProducts(pricing: Pricing): { productId: string; maxMembers: number; level: number }[] {
  return [
    { productId: pricing.roll.productId, maxMembers: pricing.freeMaxMembers, level: pricing.roll.level },
    ...pricing.tiers.flatMap((tier) => [
      { productId: tier.productId, maxMembers: tier.maxMembers, level: tier.level },
      {
        productId: tier.rollProductId,
        maxMembers: tier.maxMembers,
        level: tier.level + pricing.roll.level,
      },
    ]),
  ];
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
          roll?: unknown;
          discounts?: unknown;
        } | null;

        if (!error && answer && typeof answer.free_max_members === 'number') {
          // An answer in an older shape (no roll products) is not this list:
          // what is built in stays.
          const tiers = parseTiers(answer.tiers);
          const roll = parseRoll(answer.roll);
          const discounts = Array.isArray(answer.discounts)
            ? answer.discounts.filter((d): d is number => typeof d === 'number')
            : next.discounts;
          if (tiers && roll) {
            next = { ...next, freeMaxMembers: answer.free_max_members, tiers, roll, discounts };
          }
        }
      }

      /*
        The store's own prices, localised: every tier and every upgrade between
        two of them. Required lazily — lib/purchases.ts imports lib/events.ts,
        and nothing here should pull the store SDK in at import time.
      */
      const products = allProducts(next);
      const ids = new Set(products.map((product) => product.productId));
      for (const product of products) {
        for (const percent of next.discounts) ids.add(discountProductId(product.productId, percent));
      }
      const top = Math.max(...products.map((product) => product.level));
      for (let levels = 1; levels < top; levels++) ids.add(upgradeProductId(levels));

      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getStorePrices } = require('./purchases') as typeof import('./purchases');
      const storePrices = await getStorePrices([...ids]).catch(() => null);

      if (storePrices && Object.keys(storePrices).length > 0) {
        const merged = { ...next.storePrices, ...storePrices };
        next = { ...next, storePrices: merged };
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

/** The paid group a size falls into, or null while the group is free. */
export function groupTierFor(maxMembers: number, pricing: Pricing = current): GroupTier | null {
  if (maxMembers <= pricing.freeMaxMembers) return null;
  const { tiers } = pricing;
  return tiers.find((tier) => tier.maxMembers >= maxMembers) ?? tiers[tiers.length - 1];
}

/** A product as something to buy, at the store's price or the list's. */
function sold(
  product: { productId: string; maxMembers: number; level: number },
  pricing: Pricing
): EventTier {
  return { ...product, price: pricing.storePrices[product.productId] ?? levelPrice(product.level) };
}

/**
 * The purchase this event needs, or null when it is free.
 *
 * The group's product, or its product with the unlimited roll — and in a free
 * group the unlimited roll alone.
 */
export function tierFor(
  maxMembers: number,
  rollSize: RollSize,
  pricing: Pricing = current
): EventTier | null {
  const group = groupTierFor(maxMembers, pricing);
  const { roll } = pricing;

  if (!group) {
    if (rollSize !== null) return null;
    return sold({ productId: roll.productId, maxMembers: pricing.freeMaxMembers, level: roll.level }, pricing);
  }

  return rollSize === null
    ? sold(
        { productId: group.rollProductId, maxMembers: group.maxMembers, level: group.level + roll.level },
        pricing
      )
    : sold({ productId: group.productId, maxMembers: group.maxMembers, level: group.level }, pricing);
}

/** What the unlimited roll adds to a group's price, for the line under the rolls. */
export function rollAddOnPrice(pricing: Pricing = current): string {
  return pricing.storePrices[pricing.roll.productId] ?? levelPrice(pricing.roll.level);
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

/** The plan a product id names, or null — for ids the server hands back (`event_plan_quote()`). */
export function tierOfProduct(
  productId: string | null | undefined,
  pricing: Pricing = current
): EventTier | null {
  const product = allProducts(pricing).find((p) => p.productId === productId);
  return product ? sold(product, pricing) : null;
}

/** Something the store sells for an event that already exists. */
export type PlanPurchase = {
  productId: string;
  /** Display price. Never charged from here — the store's own price is. */
  price: string;
};

/** What an event may use today, as `event_plan_quote()` answers. */
export type Unlocked = {
  /** In units of $10 of list price; 0 is the free plan. */
  level: number;
  /** Whether the event ever bought an unlock. One that did buys upgrades. */
  paid: boolean;
};

/**
 * What a host buys to take an event from what it has unlocked to what a new
 * plan needs — null when the plan is already covered.
 *
 * Mirrors `event_plan_quote()`: an event that never paid buys the plan's own
 * product; one that did buys the difference between the two list prices,
 * `left_upgrade_10` … `_90`. A display mirror like everything here —
 * `set_event_plan()` decides, and `getPlanQuote()` asks the server which
 * product it will accept.
 */
export function upgradeFor(
  unlocked: Unlocked | null,
  needed: EventTier,
  pricing: Pricing = current
): PlanPurchase | null {
  const levels = needed.level - (unlocked?.level ?? 0);
  if (levels <= 0) return null;
  if (!unlocked?.paid) return { productId: needed.productId, price: needed.price };

  const productId = upgradeProductId(levels);
  return { productId, price: pricing.storePrices[productId] ?? levelPrice(levels) };
}

/** The display price of anything the store sells here, or null for an unknown id. */
export function priceOfProduct(productId: string, pricing: Pricing = current): string | null {
  return pricing.storePrices[productId] ?? tierOfProduct(productId, pricing)?.price ?? null;
}

/** The paid CTA. Names the price: a button that opens a store sheet must. */
export function ctaLabel(tier: EventTier): string {
  return t('onboarding.ctaPaid', { price: tier.price });
}
