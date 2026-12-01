/**
 * Purchase seam for 05.1's paid tiers.
 *
 * Every paid tier is a *consumable*, deliberately attached to no RevenueCat
 * entitlement. A host creates many events over time and pays for each one, so
 * "does this user own the product" is the wrong question — non-consumables can
 * be bought once ever, and a consumable placed inside an entitlement makes
 * RevenueCat report that entitlement unlocked forever after the first purchase.
 * The right question is "does this user have an unspent purchase", and only our
 * own database can answer it. RevenueCat is the payment rail and the receipt
 * validator; `public.purchases` is the ledger.
 *
 * Nothing here grants anything. A resolved purchase means only that the store
 * took the money — the event is created by `create_event()`, which verifies
 * against that ledger server-side. A modified client cannot talk its way in.
 */

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import { t } from '@/i18n';

import {
  getPlanQuote,
  isPurchaseUnsettled,
  setEventPlan,
  upgradeEvent,
  type Event,
  type EventPlan,
} from './events';
import { getSupabase } from './supabase';
import type { EventTier } from './tiers';

/** Same test lib/auth.ts makes for the providers. Constant for the process lifetime. */
const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * True wherever there is no store to buy from.
 *
 * In Expo Go the SDK quietly falls back to "browser mode"
 * rather than throwing, so without this check a purchase would appear to be
 * attempted and then fail somewhere less obvious.
 */
export const PURCHASES_UNAVAILABLE = IS_EXPO_GO;

/**
 * Backing out of the store sheet is not a failure — mirrors SignInCancelledError.
 * Screens catch this and return to idle silently.
 */
export class PurchaseCancelledError extends Error {
  constructor() {
    super('Purchase was cancelled');
    this.name = 'PurchaseCancelledError';
  }
}

export function isPurchaseCancelled(e: unknown): e is PurchaseCancelledError {
  return e instanceof PurchaseCancelledError;
}

type PurchasesModule = typeof import('react-native-purchases');

/**
 * Unlike `@react-native-google-signin`, this package reads
 * `NativeModules.RNPurchases` rather than calling
 * `TurboModuleRegistry.getEnforcing`, so importing it in Expo Go returns
 * undefined instead of throwing. The lazy require is kept anyway: it matches
 * `lib/auth.ts`, it survives the SDK changing that behaviour, and it keeps
 * native code off the app's boot path.
 */
function loadPurchases(): PurchasesModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-purchases') as PurchasesModule;
}

let configured = false;

function apiKey(): string {
  const isIos = Platform.OS === 'ios';
  const key = isIos
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY
    : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;

  if (!key) {
    throw new Error(
      `EXPO_PUBLIC_REVENUECAT_${isIos ? 'IOS' : 'ANDROID'}_API_KEY is not set — see docs/payments.md`
    );
  }
  return key;
}

/**
 * Configure once, anonymously.
 *
 * The real user id arrives later through `identify()`. Configuring is cheap and
 * happens on the first purchase path; there is no uid to bind at module load.
 */
function ensureConfigured(): PurchasesModule {
  if (PURCHASES_UNAVAILABLE) {
    throw new Error('In-app purchases need a development build — see docs/payments.md');
  }

  const mod = loadPurchases();
  if (configured) return mod;

  mod.default.configure({ apiKey: apiKey() });
  configured = true;
  return mod;
}

/**
 * Bind purchases to the Supabase user.
 *
 * Must run immediately after sign-in and *before* `purchaseTier()`, or the
 * receipt lands on an anonymous RevenueCat id and the webhook writes a ledger
 * row whose `user_id` matches nobody. RevenueCat aliases an anonymous id into
 * the identified one, so an earlier purchase is not lost — but we never make one
 * before this runs.
 */
export async function identify(userId: string): Promise<void> {
  const mod = ensureConfigured();
  await mod.default.logIn(userId);
}

/**
 * Called on sign-out so the next person on this device starts clean.
 *
 * Silent when purchases were never configured — signing out of a build that has
 * not bought anything is the common case, not an error.
 */
export async function forgetUser(): Promise<void> {
  if (!configured || PURCHASES_UNAVAILABLE) return;
  await loadPurchases().default.logOut();
}

/**
 * The store product for an event tier, carrying the store's own localised price.
 *
 * Throws when the store has no such product — which in practice means the SKU is
 * not approved yet, or the paid-apps agreement is not active, far more often than
 * it means a typo.
 *
 * **The free tier never reaches here.** 05.1 checks `tierFor()` before it
 * charges anything, so every tier arriving is one somebody is buying — which is
 * why this throws on a missing product rather than returning null.
 */
export async function getTierProduct(tier: EventTier) {
  return getStoreProduct(tier.productId);
}

/**
 * The store's own localised price for each of these products, by id — what
 * `loadPricing()` (lib/tiers.ts) shows on 05.1. A product the store does not
 * have is simply missing from the answer. Throws where there is no store.
 */
export async function getStorePrices(productIds: string[]): Promise<Record<string, string>> {
  const mod = ensureConfigured();
  const products = await mod.default.getProducts(productIds, mod.PRODUCT_CATEGORY.NON_SUBSCRIPTION);
  return Object.fromEntries(products.map((p) => [p.identifier, p.priceString]));
}

/**
 * The store product behind any id LEFT sells — the eleven plan products and
 * the nine upgrades (`left_upgrade_10` … `_90`), see lib/tiers.ts. `priceString` on the
 * result is the store's own localised price.
 */
export async function getStoreProduct(productId: string) {
  const mod = ensureConfigured();
  const products = await mod.default.getProducts([productId], mod.PRODUCT_CATEGORY.NON_SUBSCRIPTION);

  const product = products.find((p) => p.identifier === productId);
  if (!product) {
    throw new Error(
      `${productId} is not available in this store — check it is approved and the bundle id matches.`
    );
  }
  return product;
}

export type TierPurchase = {
  /**
   * RevenueCat's id for this transaction. Only a lookup key: the server finds
   * the purchase by it and records it under the store's own id.
   */
  transactionId: string;
  productId: string;
};

/**
 * Charge for an event. Resolves only once the store has taken the money.
 *
 * The returned `transactionId` is a *lookup hint* for the server, not a claim of
 * payment: `create-event` uses it to ask RevenueCat directly about a purchase the
 * webhook has not delivered yet. It is never trusted on its own.
 */
export async function purchaseTier(tier: EventTier): Promise<TierPurchase> {
  return purchaseProduct(tier.productId);
}

/**
 * Charge for any product LEFT sells, by id — `purchaseTier()` for a new event,
 * and the settings sheet's upgrades (`changeEventPlan()` below). The same
 * contract: resolves once the store took the money, and the id it returns only
 * helps the server find the purchase.
 */
export async function purchaseProduct(productId: string): Promise<TierPurchase> {
  const product = await getStoreProduct(productId);

  const mod = ensureConfigured();

  try {
    const { customerInfo } = await mod.default.purchaseStoreProduct(product);

    /*
      Newest transaction for this product. RevenueCat lists every consumable the
      user has ever bought, so someone creating their fourth event has four
      entries here — taking the first would spend the wrong one.
    */
    const latest = customerInfo.nonSubscriptionTransactions
      .filter((t) => t.productIdentifier === productId)
      .sort((a, b) => Date.parse(b.purchaseDate) - Date.parse(a.purchaseDate))[0];

    if (!latest) throw new Error(t('onboarding.errorNoTransaction'));

    return { transactionId: latest.transactionIdentifier, productId: latest.productIdentifier };
  } catch (e) {
    if ((e as { userCancelled?: boolean }).userCancelled) throw new PurchaseCancelledError();
    throw e;
  }
}

/**
 * Re-sync receipts after a reinstall or a failed hand-off.
 *
 * Restoring does not un-spend anything by itself — the ledger decides what is
 * still unconsumed. This only pushes the store's receipts back up to RevenueCat;
 * `restorePurchases()` in lib/events.ts is what then rebuilds our own rows.
 */
export async function restore(): Promise<void> {
  const mod = ensureConfigured();
  await mod.default.restorePurchases();
}

/**
 * Waits between attempts while an upgrade's purchase settles, in ms — the
 * same ladder `useEventCreation` climbs, for the same reason: the money has
 * changed hands, so giving up quickly is the wrong move.
 */
const UPGRADE_SETTLE_BACKOFF_MS = [500, 1000, 2000, 4000, 8000] as const;

/**
 * Purchases made for a plan change that the server has not applied yet, by
 * event and product. What keeps a retry from charging twice: the next
 * `changeEventPlan()` for the same event and product reuses the transaction.
 *
 * Memory only. After an app kill the purchase is still safe — Restore
 * Purchases writes it to the ledger, unspent — but the sheet would ask for
 * the money again; `pendingPlanPurchase()` is for telling the host first.
 */
const paidForPlan = new Map<string, string>();

const planKey = (eventId: string, productId: string) => `${eventId}:${productId}`;

/** The transaction already paid for this event and product in this session, if any. */
export function pendingPlanPurchase(eventId: string, productId: string): string | undefined {
  return paidForPlan.get(planKey(eventId, productId));
}

export type PlanChangePhase =
  /** The store's sheet is open. */
  | 'purchasing'
  /** Paid, but the server cannot see the purchase yet. Retrying on a backoff. */
  | 'settling'
  | 'applying';

/**
 * Change an event's group and roll, paying the difference when there is one.
 *
 * `useEventCreation`'s order, for an event that exists: ask the server what
 * the plan costs this event (`getPlanQuote()`); when nothing, apply it; else
 * pay first — the tier's own product from free, an upgrade from a paid tier —
 * and then have `upgrade-event` spend that purchase on the event. A purchase
 * that is never applied stays unspent in the ledger; nothing here grants
 * anything.
 *
 * Throws `PurchaseCancelledError` when the store sheet is dismissed (return to
 * idle silently), `PurchaseUnsettledError` when the server still cannot see
 * the purchase after the backoff (calling again reuses it, no second charge),
 * and the server's refusals with their `hint` (`shrink`, `below_members`,
 * `event_closed`, …) — go through `messageFor()`.
 */
export async function changeEventPlan(
  eventId: string,
  plan: EventPlan,
  onPhase?: (phase: PlanChangePhase) => void
): Promise<Event> {
  const quote = await getPlanQuote(eventId, plan);
  const productId = quote.purchaseProductId;

  if (!productId) {
    onPhase?.('applying');
    return setEventPlan(eventId, plan);
  }

  const key = planKey(eventId, productId);
  let transactionId = paidForPlan.get(key);

  if (!transactionId) {
    /*
      Bind purchases to the real user first, as 05.1 does. Read from the
      Supabase client rather than lib/auth, which imports this module.
    */
    if (!PURCHASES_UNAVAILABLE) {
      const { data } = await getSupabase().auth.getSession();
      const user = data.session?.user;
      if (!user) throw new Error(t('onboarding.errorNeedSignIn'));
      await identify(user.id);
    }

    onPhase?.('purchasing');
    transactionId = (await purchaseProduct(productId)).transactionId;
    paidForPlan.set(key, transactionId);
  }

  onPhase?.('applying');
  let lastError: unknown;

  for (const wait of [...UPGRADE_SETTLE_BACKOFF_MS, null]) {
    try {
      const event = await upgradeEvent(eventId, plan, transactionId);
      // Spent: holding it any longer would offer it to a second change.
      paidForPlan.delete(key);
      return event;
    } catch (e) {
      if (!isPurchaseUnsettled(e)) throw e;
      lastError = e;
      if (wait === null) break;
      onPhase?.('settling');
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }

  throw lastError;
}
