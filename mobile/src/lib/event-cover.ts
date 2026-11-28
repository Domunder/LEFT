/**
 * The event image (2026-11-21, the user) — picked by the host on the creation
 * step after the look, shown through the look behind 12, behind 09's QR and on
 * a Moments card that has no photos yet.
 *
 * `events.cover` (migration `20261121162520_event_cover.sql`):
 *   null        no choice → a stock picture seeded by the event id
 *   'sample-N'  one of `COVER_SAMPLES`
 *   'upload'    the host's own photo at `photos/{event_id}/cover.jpg`
 *
 * The file sits in the photos bucket under the event's folder, so the purge,
 * account deletion and the orphan sweep remove it with the photos. Members may
 * read it before the reveal (its own storage policy); only the host writes it.
 */

import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';

import { COVER_SAMPLES, coverFor } from '@/constants/samples';
import type { Event } from './events';
import { resizePhoto } from './look-shader';
import { getSupabase } from './supabase';
import { signedUrls, uploadJpeg } from './storage';

/** What the creation step hands over: a stock key, or a local file to upload. */
export type CoverChoice = { kind: 'sample'; key: string } | { kind: 'upload'; uri: string };

export function coverPath(eventId: string): string {
  return `${eventId}/cover.jpg`;
}

/** The stock picture for a key, or the event's seeded default. */
function sampleSource(event: Pick<Event, 'id' | 'cover'>): number {
  const picked = COVER_SAMPLES.find((sample) => sample.key === event.cover);
  return picked ? picked.source : coverFor(event.id).source;
}

/**
 * The picture to draw for an event: a bundled `require` or a signed URL.
 * Until an uploaded cover's URL is known (or if it cannot be signed) the
 * seeded stock picture stands in.
 */
export function useEventCover(
  event: Pick<Event, 'id' | 'cover'> | null | undefined,
): number | string | null {
  const [url, setUrl] = useState<{ id: string; uri: string } | null>(null);
  const id = event?.id;
  const uploaded = event?.cover === 'upload';

  useEffect(() => {
    if (!id || !uploaded) return;
    let cancelled = false;
    const path = coverPath(id);
    signedUrls([path])
      .then((urls) => {
        const uri = urls.get(path);
        if (uri && !cancelled) setUrl({ id, uri });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [id, uploaded]);

  if (!event) return null;
  if (uploaded && url?.id === event.id) return url.uri;
  return sampleSource(event);
}

/**
 * An uploaded event image's long edge and JPEG quality. 2000 since 2026-11-28
 * (was the thumbnail's 1080): the picture fills a guest's whole screen on 11,
 * some 1200 px wide, and 1080 on the long edge was soft there.
 */
const COVER_LONG_EDGE = 2000;
const COVER_QUALITY = 84;

/**
 * Save the host's choice on a freshly created event. An own photo is resized
 * (`COVER_LONG_EDGE`) without a look, uploaded, then named on the row. Throws on failure; the caller
 * decides whether that is worth stopping for (creation is not).
 */
export async function applyCover(eventId: string, choice: CoverChoice): Promise<void> {
  let cover: string;
  if (choice.kind === 'upload') {
    const bytes = await new File(choice.uri).bytes();
    const jpeg = resizePhoto(bytes, COVER_LONG_EDGE, COVER_QUALITY);
    await uploadJpeg(coverPath(eventId), jpeg.buffer as ArrayBuffer);
    cover = 'upload';
  } else {
    cover = choice.key;
  }

  const { error } = await getSupabase().from('events').update({ cover }).eq('id', eventId);
  if (error) throw error;
}

/** What to draw for a choice that is not saved yet: the stock picture or the local file. */
export function choiceSource(choice: CoverChoice): number | string {
  if (choice.kind === 'upload') return choice.uri;
  return (COVER_SAMPLES.find((s) => s.key === choice.key) ?? COVER_SAMPLES[0]).source;
}

/**
 * The creation step's preselection: the landing's mountains ("sample-7"; the
 * user, 2026-11-28 — it was the first stock picture). Moments created before
 * keep what they have.
 */
export const DEFAULT_COVER: CoverChoice = {
  kind: 'sample',
  key: 'sample-7',
};
