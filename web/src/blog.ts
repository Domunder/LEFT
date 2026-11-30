/** What the blog's two pages share: the posts in order, photos, dates, links. */
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { GUIDES } from './guides';

export type Post = CollectionEntry<'blog'>;

const PHOTOS = import.meta.glob<{ default: ImageMetadata }>('./assets/photos/*.jpg', { eager: true });

/** Newest first. */
export async function allPosts(): Promise<Post[]> {
  const posts = await getCollection('blog');
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function photoFor(post: Post): ImageMetadata {
  const found = PHOTOS[`./assets/photos/${post.data.photo}.jpg`];
  if (!found) throw new Error(`blog/${post.id}: no photo "${post.data.photo}" in src/assets/photos/`);
  return found.default;
}

const WEDDING_SET = import.meta.glob<{ default: ImageMetadata }>('./assets/photos/lena-tom/*.jpg', { eager: true });

type Kind = 'wedding' | 'party' | 'trip';
const KIND_OF_WORD: Record<string, Kind> = { wedding: 'wedding', trip: 'trip', party: 'party', birthday: 'party', dinner: 'party', grandpa: 'party' };
const KIND_OF_CLUSTER: Record<string, Kind> = { Weddings: 'wedding', Parties: 'party', Trips: 'trip' };
/** Not prints: a picture of a card, the demo's stock picture, and the camera mock's own last-shot tile. */
const NOT_EXTRAS = ['app-clip-header', 'invite-card', 'sample-3', 'friends-laugh'];
/** The set's graded copies of wedding-couple, -toast, -champagne and -dance: the same pictures again. */
const SET_TWINS = /\/(05|16|18|20)-/;
/** How many other photos each composition of BlogHero shows. */
const EXTRAS = { camera: 2, missions: 1, developing: 4, album: 4, viewer: 6, invite: 0 } as const;

const kindOf = (post: Post): Kind =>
  KIND_OF_WORD[post.data.photo.split('-')[0]] ?? KIND_OF_CLUSTER[post.data.cluster] ?? 'party';

function pool(kind: Kind, hero: Post['data']['hero']): { key: string; image: ImageMetadata }[] {
  const named = Object.entries(PHOTOS)
    .map(([file, mod]) => ({ key: file.slice('./assets/photos/'.length, -4), image: mod.default }))
    .filter(({ key }) => !NOT_EXTRAS.includes(key) && KIND_OF_WORD[key.split('-')[0]] === kind);
  // The phone's album already shows the graded wedding set; beside it only the others.
  const set = kind === 'wedding' && hero !== 'album'
    ? Object.entries(WEDDING_SET)
        .filter(([file]) => !SET_TWINS.test(file))
        .map(([file, mod]) => ({ key: file, image: mod.default }))
    : [];
  return [...named, ...set].sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * The other photos on an article's cover (prints, film frames): the same kind
 * of event as its `photo`, never the photo itself, and dealt oldest article
 * first from the least used — so covers do not share pictures until the pool
 * runs out, and a new article never changes an older one's cover.
 */
export function coverExtras(post: Post, posts: Post[]): ImageMetadata[] {
  const used = new Map<string, number>();
  const oldestFirst = [...posts].sort((a, b) => a.data.date.getTime() - b.data.date.getTime() || a.id.localeCompare(b.id));
  for (const other of oldestFirst) used.set(other.data.photo, (used.get(other.data.photo) ?? 0) + 1);
  for (const other of oldestFirst) {
    const picked = pool(kindOf(other), other.data.hero)
      .filter(({ key }) => key !== other.data.photo)
      // Stable for equal counts: `sort` keeps the pool's order.
      .sort((a, b) => (used.get(a.key) ?? 0) - (used.get(b.key) ?? 0))
      .slice(0, EXTRAS[other.data.hero]);
    for (const { key } of picked) used.set(key, (used.get(key) ?? 0) + 1);
    if (other.id === post.id) return picked.map(({ image }) => image);
  }
  return [];
}

const HEROES = import.meta.glob<{ default: ImageMetadata }>('./assets/blog-heroes/*.jpg', { eager: true });

/**
 * The photographed cover (`npm run blog:heroes`), 1600x900: the front page's
 * card and the social card. Undefined until the script has run for the article.
 */
export function heroFor(post: Post): ImageMetadata | undefined {
  return HEROES[`./assets/blog-heroes/${post.id}.jpg`]?.default;
}

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const formatDate = (date: Date) => DATE.format(date);

/** At 220 words a minute, never less than one. */
export function readingMinutes(post: Post): number {
  const words = (post.body ?? '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** A `related` slug is another article or one of the search pages. */
export function resolveRelated(slugs: string[], posts: Post[]): { href: string; label: string }[] {
  return slugs.flatMap((slug) => {
    const post = posts.find((other) => other.id === slug);
    if (post) return [{ href: `/blog/${post.id}/`, label: post.data.title }];
    const guide = GUIDES.find((other) => other.slug === slug);
    if (guide) return [{ href: `/${guide.slug}/`, label: guide.short }];
    return [];
  });
}
