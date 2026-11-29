/**
 * The album — what `(library)/album/[id]` shows, before and after the reveal.
 *
 * Reads only. Who may see what is decided by RLS: before the event is developed
 * `listPhotos()` returns the caller's own frames and nothing else. The gallery
 * before the reveal (2026-11-23) is the viewer's own frames (`loadMyShots`) and,
 * for everyone else's, only what `event_gallery()` tells every member: who took
 * it and its blurhash — never a file.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as MediaLibrary from 'expo-media-library';
import { Platform, Share } from 'react-native';

import { track } from './analytics';
import { getSession } from './auth';
import { getEvent, isDeveloped, isRevealed, listMembers, revealAt, type Event } from './events';
import { loadMyShots, type MyShot } from './my-shots';
import { listEventGallery, listPhotos, type Photo } from './photos';
import { signedUrls } from './storage';
import { getSupabase } from './supabase';

export type AlbumPhoto = {
  id: string;
  /** The row, for moderation (`deletePhoto`). */
  row: Photo;
  thumbUri: string;
  storagePath: string;
  width: number | null;
  height: number | null;
  /** The photographer's name; undefined once their account is gone. */
  author?: string;
  mine: boolean;
};

/** A tile of the gallery before the reveal. */
export type HiddenPhoto =
  | { kind: 'mine'; id: string; takenAt: string; shot: MyShot; author?: string }
  | {
      kind: 'hidden';
      id: string;
      takenAt: string;
      /** Null: a dark frame (upload on its way, or an older client). */
      blurhash: string | null;
      author?: string;
    };

export type Album = {
  event: Event;
  /**
   * Everyone's photos are readable (`is_event_revealed()`): the grid and the
   * viewer hold the whole album. For a live reveal this is true while the
   * event still runs — see `running`.
   */
  developed: boolean;
  /** The event is not over yet: the camera is open and the end is counted down. */
  running: boolean;
  /** What the countdown runs to: the end while running, then a delayed reveal. Null: nothing to wait for. */
  waitsFor: string | null;
  isHost: boolean;
  memberCount: number;
  /** Frames taken by everyone, from the roster — known before the reveal. */
  shotsTaken: number;
  /** Empty until the event is developed. */
  photos: AlbumPhoto[];
  /** Before the reveal: every photo, newest first — the viewer's own sharp. Empty after. */
  hidden: HiddenPhoto[];
};

/** Storage signs this many paths per request without complaint. */
const SIGN_BATCH = 200;

// --- in memory: an album opens at once (2026-11-29) -----------------------------
//
// The user's recording: a tap on a pile opened a dark page with a spinner,
// then everything at once, then the tiles again. Now a loaded album is kept
// for this run, Moments starts loading a developed one before it is tapped
// (`prefetchAlbum`), and a refresh reuses the thumbnails' signed URLs — a
// new URL is a cache miss in expo-image, and every tile drew itself again.
//
// Never across users: both maps are emptied on any sign-in or sign-out, so the
// next person on the phone never gets a live URL into someone else's event.

/** A signed URL lives an hour (`signedUrls`); reused for less than that. */
const URL_REUSE_MS = 45 * 60 * 1000;
/** Thumbnails fetched into the image cache ahead of the first screen. */
const PREFETCH_THUMBS = 12;

const albums = new Map<string, Album>();
const loading = new Map<string, Promise<Album>>();
const urlMemory = new Map<string, { url: string; at: number }>();
let watching = false;

function forgetOnAuthChange(): void {
  if (watching) return;
  watching = true;
  getSupabase().auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
      albums.clear();
      urlMemory.clear();
    }
  });
}

/** The album as last loaded in this run, to draw at once while it refreshes. */
export function cachedAlbum(eventId: string | undefined): Album | null {
  return eventId ? (albums.get(eventId) ?? null) : null;
}

/** Load in the background (Moments, before a tap) and warm the first thumbnails. */
export function prefetchAlbum(eventId: string): void {
  if (albums.has(eventId) || loading.has(eventId)) return;
  loadAlbum(eventId)
    .then((album) => {
      const first = album.photos.slice(0, PREFETCH_THUMBS).map((photo) => photo.thumbUri);
      if (first.length > 0) void Image.prefetch(first).catch(() => false);
    })
    .catch(() => undefined);
}

async function signAll(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const now = Date.now();
  const missing: string[] = [];
  for (const path of paths) {
    const known = urlMemory.get(path);
    if (known && now - known.at < URL_REUSE_MS) urls.set(path, known.url);
    else missing.push(path);
  }
  for (let i = 0; i < missing.length; i += SIGN_BATCH) {
    const batch = await signedUrls(missing.slice(i, i + SIGN_BATCH));
    batch.forEach((url, path) => {
      urls.set(path, url);
      urlMemory.set(path, { url, at: now });
    });
  }
  return urls;
}

/** One load per album at a time; the result is kept for `cachedAlbum`. */
export function loadAlbum(eventId: string): Promise<Album> {
  forgetOnAuthChange();
  const running = loading.get(eventId);
  if (running) return running;
  const next = fetchAlbum(eventId)
    .then((album) => {
      albums.set(eventId, album);
      return album;
    })
    .finally(() => loading.delete(eventId));
  loading.set(eventId, next);
  return next;
}

async function fetchAlbum(eventId: string): Promise<Album> {
  const [event, members, session] = await Promise.all([
    getEvent(eventId),
    listMembers(eventId),
    getSession(),
  ]);
  const userId = session?.user.id;
  const developed = isRevealed(event);
  const running = !isDeveloped(event);
  const reveal = revealAt(event);

  const base = {
    event,
    developed,
    running,
    waitsFor: running ? event.ends_at : !developed && reveal ? reveal.toISOString() : null,
    isHost: event.host_id === userId,
    memberCount: members.length,
    shotsTaken: members.reduce((sum, member) => sum + member.shots_taken, 0),
  };
  const names = new Map(members.map((member) => [member.user_id, member.display_name]));
  if (!developed) {
    const [mine, rows] = await Promise.all([
      loadMyShots(eventId),
      // Without the list the viewer still has their own frames.
      listEventGallery(eventId).catch(() => []),
    ]);
    const me = userId ? names.get(userId) : undefined;
    const hidden: HiddenPhoto[] = [
      ...mine.map((shot): HiddenPhoto => ({
        kind: 'mine',
        id: shot.id,
        takenAt: shot.takenAt,
        shot,
        author: me,
      })),
      ...rows
        .filter((row) => row.userId !== userId)
        .map((row): HiddenPhoto => ({
          kind: 'hidden',
          id: row.id,
          takenAt: row.takenAt,
          blurhash: row.blurhash,
          author: row.userId ? names.get(row.userId) : undefined,
        })),
    ].sort((a, b) => b.takenAt.localeCompare(a.takenAt));
    return { ...base, photos: [], hidden };
  }

  const rows = await listPhotos(eventId);
  const urls = await signAll(rows.flatMap((row) => (row.thumb_path ? [row.thumb_path] : [])));

  const photos = rows.flatMap((row): AlbumPhoto[] => {
    const thumbUri = row.thumb_path ? urls.get(row.thumb_path) : undefined;
    if (!thumbUri || !row.storage_path) return [];
    return [
      {
        id: row.id,
        row,
        thumbUri,
        storagePath: row.storage_path,
        width: row.width,
        height: row.height,
        author: row.user_id ? names.get(row.user_id) : undefined,
        mine: row.user_id === userId,
      },
    ];
  });

  return { ...base, photos, hidden: [] };
}

/** A signed URL for one original, or undefined when it cannot be had. */
export async function originalUrl(photo: AlbumPhoto): Promise<string | undefined> {
  return (await signedUrls([photo.storagePath])).get(photo.storagePath);
}

// --- save and share ---------------------------------------------------------

/** Originals fetched for saving or sharing. The system may clear it. */
function exportDir(): Directory {
  const dir = new Directory(Paths.cache, 'album-export');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** The original on disk, downloaded once. */
async function localOriginal(photo: AlbumPhoto): Promise<File> {
  const file = new File(exportDir(), `${photo.id}.jpg`);
  if (file.exists && file.size > 0) return file;

  const url = await originalUrl(photo);
  if (!url) throw new Error('The photo could not be loaded');
  if (file.exists) file.delete();
  return File.downloadFileAsync(url, file);
}

export class PhotoAccessDeniedError extends Error {
  constructor() {
    super('Photo access was not granted');
    this.name = 'PhotoAccessDeniedError';
  }
}

/** Ask once for write-only access to the photo library. */
export async function ensureCanSave(): Promise<void> {
  const permission = await MediaLibrary.requestPermissionsAsync(true);
  if (!permission.granted) throw new PhotoAccessDeniedError();
}

/** Save one original to the phone's photo library. Call `ensureCanSave()` first. */
export async function savePhoto(photo: AlbumPhoto): Promise<void> {
  const file = await localOriginal(photo);
  await MediaLibrary.Asset.create(file.uri);
}

/**
 * Open the system share sheet for one original.
 *
 * iOS uses RN's own `Share`, which takes a file URL and needs no native module.
 * Android's `Share` can only send text, so there the file goes through
 * `expo-sharing` — required lazily, because a dev build made before the package
 * was added does not contain it. **The Android path has never run on a device.**
 */
export async function sharePhoto(photo: AlbumPhoto): Promise<void> {
  const file = await localOriginal(photo);

  if (Platform.OS === 'android') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Sharing = require('expo-sharing') as typeof import('expo-sharing');
    await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg' });
    return;
  }

  await Share.share({ url: file.uri });
}

// --- the reveal, once per film and phone -------------------------------------

const REVEAL_PREFIX = 'left:reveal-seen:';

export async function hasSeenReveal(eventId: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(REVEAL_PREFIX + eventId)) === '1';
  } catch {
    // Playing it twice is better than never.
    return false;
  }
}

export async function markRevealSeen(eventId: string, photoCount: number): Promise<void> {
  track('reveal_seen', { photos: photoCount });

  try {
    await AsyncStorage.setItem(REVEAL_PREFIX + eventId, '1');
  } catch {
    // It plays again next time; nothing to do about it here.
  }
}
