/**
 * Moments, read while the splash is still up (2026-11-29, the user: the
 * library showed a spinner, then everything popped in).
 *
 * The root layout starts `preloadMoments()` for a returning user and keeps the
 * native splash — LEFT's logo on #101010 — up until it settles or
 * `PRELOAD_BUDGET_MS` passes, then fades the splash away. Moments takes the
 * result with `takePreloadedMoments()` on its first render, so the cards and
 * prints are there on the first frame. The cheap version of a launch
 * animation: no second, drawn splash to keep in sync with the native one.
 *
 * Taken once: every later focus of Moments reads fresh, as before.
 */
import { Image } from 'expo-image';

import { loadCovers, type FilmCover } from '@/lib/covers';
import { listMyEventSummaries, type EventSummary } from '@/lib/events';
import { hiddenMoments } from '@/lib/hidden-moments';

/** The longest the splash waits for the library. Past it, Moments loads as before. */
export const PRELOAD_BUDGET_MS = 2500;

/** How many cover pictures are fetched into the image cache before the splash goes. */
const PREFETCH_IMAGES = 9;

export type PreloadedMoments = {
  events: EventSummary[];
  covers: Map<string, FilmCover>;
};

/** A preload nobody took within this long is dropped — it belongs to launch only. */
const KEEP_MS = 30_000;

let ready: (PreloadedMoments & { at: number }) | null = null;

/** Reads the list and its covers and warms the first pictures. Never throws. */
export async function preloadMoments(): Promise<void> {
  try {
    const [all, hidden] = await Promise.all([listMyEventSummaries(), hiddenMoments()]);
    const events = all.filter((event) => !hidden.has(event.id));
    const covers = await loadCovers(events).catch(() => new Map<string, FilmCover>());
    const uris = [...covers.values()].flatMap((cover) => cover.uris).slice(0, PREFETCH_IMAGES);
    if (uris.length > 0) await Image.prefetch(uris).catch(() => false);
    ready = { events, covers, at: Date.now() };
  } catch {
    // Offline or signed out: Moments loads on its own, with its spinner.
  }
}

/** The preloaded library, once. Null when nothing was preloaded (or it was taken). */
export function takePreloadedMoments(): PreloadedMoments | null {
  const taken = ready;
  ready = null;
  if (!taken || Date.now() - taken.at > KEEP_MS) return null;
  return { events: taken.events, covers: taken.covers };
}
