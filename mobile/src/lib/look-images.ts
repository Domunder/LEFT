/**
 * The pictures `LookPreview` draws, decoded once and kept.
 *
 * Skia's own `useImage` reads and decodes its file every time a preview
 * mounts, so 03 opened with empty prints that filled in a moment later (the
 * user, 2026-11-28). Here a bundled picture is decoded once — its pixels too,
 * not only its header — and every later preview gets it on its first render.
 * `preloadLookImages()` does that ahead of time; onboarding calls it for 03's
 * pictures while the host is still on 02.
 *
 * Only bundled pictures (`require`) are kept: there are a handful of them. A
 * URL (an event's own cover) is loaded for the preview that asks and dropped
 * with it.
 *
 * Skia is only touched inside functions, never at import time.
 */

import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export type LookImageSource = number | string;

/** 03's three sample prints, front first. Credits beside each file. */
export const LOOK_STAGE_PHOTOS: readonly number[] = [
  require('@/assets/images/landing/friends.jpg'),
  require('@/assets/images/landing/mountains.jpg'),
  require('@/assets/images/covers/cover-2.jpg'),
];

const kept = new Map<number, SkImage>();
const loading = new Map<number, Promise<SkImage | null>>();

async function decode(source: LookImageSource): Promise<SkImage | null> {
  const uri = typeof source === 'string' ? source : Image.resolveAssetSource(source)?.uri;
  if (!uri) return null;
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) return null;
  // An encoded image decodes its pixels on first draw; do it now instead.
  return image.makeNonTextureImage() ?? image;
}

function load(source: number): Promise<SkImage | null> {
  const known = kept.get(source);
  if (known) return Promise.resolve(known);
  let pending = loading.get(source);
  if (!pending) {
    pending = decode(source)
      .then((image) => {
        if (image) kept.set(source, image);
        return image;
      })
      .catch(() => null)
      .finally(() => loading.delete(source));
    loading.set(source, pending);
  }
  return pending;
}

/** Decode bundled pictures ahead of the screen that shows them. Never throws. */
export function preloadLookImages(sources: readonly number[]) {
  for (const source of sources) void load(source);
}

/** The decoded picture, or null until it is there. A kept one is there at once. */
export function useLookImage(source: LookImageSource): SkImage | null {
  const [loaded, setLoaded] = useState<{ source: LookImageSource; image: SkImage } | null>(null);
  const ready = typeof source === 'number' ? kept.get(source) : undefined;

  useEffect(() => {
    if (ready) return;
    let alive = true;
    const pending = typeof source === 'number' ? load(source) : decode(source).catch(() => null);
    pending.then((image) => {
      if (alive && image) setLoaded({ source, image });
    });
    return () => {
      alive = false;
    };
  }, [source, ready]);

  if (ready) return ready;
  return loaded && loaded.source === source ? loaded.image : null;
}
