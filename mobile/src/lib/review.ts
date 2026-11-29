/**
 * Asking for a rating (2026-11-29, the user: "after the photos are
 * developed … only the users that did not give feedback").
 *
 * Apple's own rating sheet (`SKStoreReviewController`, through
 * `expo-store-review`): five stars right in the app, sent to the App Store
 * without leaving LEFT. It is the only way a rating can be given in place —
 * a link to the App Store cannot arrive with stars filled in — and the only
 * kind of prompt the App Store guidelines allow (5.6.1: no own "do you like
 * us?" screens in front of it).
 *
 * **The moment:** someone has looked through a developed album — opened at
 * least `MIN_VIEWED` photos in the viewer — and just closed the viewer. They
 * have seen what LEFT made, nothing is in their way, and the sheet comes over
 * the album they are enjoying, not over a screen they are leaving.
 *
 * **Who is asked:** once per phone in `REASK_DAYS`, never again after the
 * stars in Settings were used. Apple adds its own limits on top (at most
 * three times a year, never again for someone who rated this version) and
 * may decide not to show the sheet at all; that is not visible to the app.
 * In a development or TestFlight build the sheet always shows and sends
 * nothing.
 *
 * `expo-store-review` is native (added 2026-11-29): a build made before it
 * simply never asks.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type StoreReviewModule = typeof import('expo-store-review');

/** Photos opened in the viewer of one developed album before it may ask. */
export const MIN_VIEWED = 3;
/** After the viewer closes, so the sheet does not land on its closing motion. */
const DELAY_MS = 900;
/** A phone that was asked is not asked again before this. */
const REASK_DAYS = 120;

const ASKED_KEY = 'left:review-asked-at';
const RATED_KEY = 'left:review-rated';

let cached: StoreReviewModule | null | undefined;

function load(): StoreReviewModule | null {
  if (cached !== undefined) return cached;
  if (Platform.OS !== 'ios' || !requireOptionalNativeModule('ExpoStoreReview')) {
    cached = null;
    return cached;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cached = require('expo-store-review') as StoreReviewModule;
  } catch {
    cached = null;
  }
  return cached;
}

/** The stars in Settings were used: never ask in the app again. */
export async function markRatedInSettings(): Promise<void> {
  await AsyncStorage.setItem(RATED_KEY, '1').catch(() => undefined);
}

/** Whether this phone may be asked now. */
async function mayAsk(): Promise<boolean> {
  try {
    if ((await AsyncStorage.getItem(RATED_KEY)) !== null) return false;
    const asked = await AsyncStorage.getItem(ASKED_KEY);
    if (asked === null) return true;
    return Date.now() - Number(asked) > REASK_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

let pending = false;

/**
 * After the viewer of a developed album closed: asks, a moment later, when
 * `viewed` reached `MIN_VIEWED` and this phone may be asked. Never throws.
 */
export function askForReviewAfterAlbum(viewed: number): void {
  if (viewed < MIN_VIEWED || pending) return;
  const module = load();
  if (!module) return;
  pending = true;

  void (async () => {
    try {
      if (!(await mayAsk())) return;
      if (!(await module.hasAction())) return;
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
      await AsyncStorage.setItem(ASKED_KEY, String(Date.now()));
      await module.requestReview();
    } catch {
      // Not shown, nothing lost.
    } finally {
      pending = false;
    }
  })();
}
