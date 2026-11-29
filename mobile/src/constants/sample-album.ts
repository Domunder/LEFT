/**
 * The sample album on Moments (2026-11-29, the user): a developed wedding,
 * shown as a pile while someone has no developed moment of their own, so the
 * table is never bare and a new user sees what they will get.
 *
 * Bundled pictures of one wedding (credits in
 * `assets/images/sample-album/CREDITS.md`); nothing is on the server. The
 * names are the guests who "took" them, for the viewer's caption.
 */

export type SamplePhoto = {
  id: string;
  source: number;
  width: number;
  height: number;
  by: string;
};

const BY = ['Anna', 'Marco', 'Lea', 'Jonas', 'Mia', 'Noah'];

export const SAMPLE_ALBUM: readonly SamplePhoto[] = [
  // The order the album shows them in; the first three are the pile.
  require('../../assets/images/sample-album/wedding-5.jpg'),
  require('../../assets/images/sample-album/wedding-1.jpg'),
  require('../../assets/images/sample-album/wedding-4.jpg'),
  require('../../assets/images/sample-album/wedding-2.jpg'),
  require('../../assets/images/sample-album/wedding-6.jpg'),
  require('../../assets/images/sample-album/wedding-3.jpg'),
  require('../../assets/images/sample-album/wedding-8.jpg'),
  require('../../assets/images/sample-album/wedding-7.jpg'),
  require('../../assets/images/sample-album/wedding-9.jpg'),
].map((source: number, i) => ({
  id: `sample-${i + 1}`,
  source,
  width: 720,
  height: 1080,
  by: BY[i % BY.length],
}));

/** How many people the sample album says took part. */
export const SAMPLE_PEOPLE = BY.length;
