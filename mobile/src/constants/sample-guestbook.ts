/**
 * Sample guest book entries (2026-11-29, the user): what hangs on the wall of
 * an empty guest book (`components/ui/guestbook-wall.tsx`), and the book of
 * the sample wedding album on Moments (`(library)/guestbook/sample`).
 *
 * Bundled pictures of the sample wedding; nothing is on the server. The notes
 * are keys, translated where they are drawn.
 */

import type { TKey } from '@/i18n';

export type SampleEntry = {
  id: string;
  /** A bundled picture, or null for a note without one. */
  source: number | null;
  noteKey: TKey;
  by: string;
};

/** The id the guest book route takes for the sample album's book. */
export const SAMPLE_BOOK_ID = 'sample';

export const SAMPLE_GUESTBOOK: readonly SampleEntry[] = [
  {
    id: 'sample-entry-1',
    source: require('../../assets/images/sample-album/wedding-2.jpg'),
    noteKey: 'album.guestbookSample1',
    by: 'Anna',
  },
  { id: 'sample-entry-2', source: null, noteKey: 'album.guestbookSample2', by: 'Marco' },
  {
    id: 'sample-entry-3',
    source: require('../../assets/images/sample-album/wedding-6.jpg'),
    noteKey: 'album.guestbookSample3',
    by: 'Lea',
  },
  { id: 'sample-entry-4', source: null, noteKey: 'album.guestbookSample4', by: 'Jonas' },
];
