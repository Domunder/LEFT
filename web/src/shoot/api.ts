/**
 * The web camera's side of the server — the same doors the app uses.
 *
 * Nothing here is new on the server: a browser guest is an anonymous Supabase
 * user exactly like an app guest, joins with `join_event()`, spends frames with
 * `claim_shot()`, uploads under the bucket's pinned paths and attaches them
 * with `mark_photo_uploaded()`. The roll, the cap and the reveal are enforced
 * by the database, so a browser cannot do anything the app could not.
 *
 * Mirrors `mobile/src/lib/{events,photos,storage,auth}.ts`; keep the two in
 * step when a door changes.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../generated/database';
import { SITE } from '../site';

type Tables = Database['public']['Tables'];
export type Event = Tables['events']['Row'];
export type Member = Tables['event_members']['Row'];
export type Photo = Tables['photos']['Row'];
export type FilmLook = Database['public']['Enums']['film_look'];

const URL_ = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const KEY = (import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY) as string | undefined;

export const PHOTO_BUCKET = 'photos';
export const MAX_NAME_LENGTH = 60;

export function isConfigured(): boolean {
  return Boolean(URL_ && KEY);
}

let client: SupabaseClient<Database> | null = null;

export function db(): SupabaseClient<Database> {
  if (client) return client;
  if (!URL_ || !KEY) throw new Error('The camera is not set up on this site yet.');
  // The session lives in localStorage: a guest who closes the tab and opens
  // the link again is the same member with the same roll.
  client = createClient<Database>(URL_, KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}

/** The signed-in user's id, signing in anonymously first if there is nobody. Idempotent. */
export async function ensureGuest(): Promise<string> {
  const { data } = await db().auth.getSession();
  if (data.session) return data.session.user.id;

  const { data: signed, error } = await db().auth.signInAnonymously();
  if (error) throw error;
  if (!signed.user) throw new Error('Anonymous sign-in returned no user');
  return signed.user.id;
}

export async function currentUserId(): Promise<string | null> {
  const { data } = await db().auth.getSession();
  return data.session?.user.id ?? null;
}

export async function joinEvent(code: string, name: string): Promise<string> {
  const { data, error } = await db().rpc('join_event', {
    p_invite_code: code,
    p_display_name: name,
  });
  if (error) throw error;
  return data;
}

export async function getEvent(eventId: string): Promise<Event> {
  const { data, error } = await db().from('events').select().eq('id', eventId).single();
  if (error) throw error;
  return data;
}

/** The caller's own roster row, or null when they are not (or no longer) a member. */
export async function getMyMember(eventId: string, userId: string): Promise<Member | null> {
  const { data, error } = await db()
    .from('event_members')
    .select()
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listMembers(eventId: string): Promise<Member[]> {
  const { data, error } = await db().from('event_members').select().eq('event_id', eventId);
  if (error) throw error;
  return data ?? [];
}

type RevealFields = Pick<Event, 'status' | 'ends_at'> &
  Partial<Pick<Event, 'reveal_mode' | 'reveal_delay_hours'>>;

/** "The event is over": the cameras' end, by status or by the clock. */
export function isOver(event: RevealFields, now = Date.now()): boolean {
  return event.status === 'developed' || new Date(event.ends_at).getTime() <= now;
}

/**
 * When everyone's photos show (reveal modes, 1.3.0): the end, or — for a
 * delayed reveal — `reveal_delay_hours` after it ("Develop now" sets the delay
 * to 0). On a server from before the migration the fields are missing and
 * this is the end. For a live reveal it is still the end that is counted down
 * to: the photos are there already.
 */
export function albumOpensAt(event: RevealFields): number {
  const end = new Date(event.ends_at).getTime();
  return event.reveal_mode === 'delayed' ? end + (event.reveal_delay_hours ?? 0) * 3_600_000 : end;
}

/**
 * "Members may read everyone's photos" — the server's `is_event_revealed()`:
 * at the end, a delay after it, or (a live reveal) as soon as the event runs.
 */
export function isRevealed(event: RevealFields, now = Date.now()): boolean {
  if (event.reveal_mode === 'live') return event.status !== 'setup';
  if (event.reveal_mode === 'delayed') return isOver(event, now) && albumOpensAt(event) <= now;
  return isOver(event, now);
}

/** A live reveal while the event still runs: the album is open and the cameras are too. */
export function isLiveReveal(event: RevealFields, now = Date.now()): boolean {
  return event.reveal_mode === 'live' && event.status === 'live' && !isOver(event, now);
}

export class RollEmptyError extends Error {
  constructor() {
    super('Your roll is empty');
    this.name = 'RollEmptyError';
  }
}

export class EventClosedError extends Error {
  constructor() {
    super('The cameras are not open');
    this.name = 'EventClosedError';
  }
}

// ---------------------------------------------------------------------------
// The demo ("Try LEFT") and the host's "Develop now"
// ---------------------------------------------------------------------------

/**
 * The reserved code behind `leftmoment.com/j/TRYLEFT`: never a real invite.
 * It opens a private demo moment for the visitor (`start_demo()`).
 */
export const DEMO_CODE: string = SITE.demoCode;

/** Too many demos were started today (`hint = 'demo_limit'`). */
export class DemoLimitError extends Error {
  constructor() {
    super('The demo is taking a break for today. Come back tomorrow, or get the app.');
    this.name = 'DemoLimitError';
  }
}

/** `events.demo` ('visitor' on a demo moment) is not in the generated types yet. */
export function isDemo(event: Event | null): boolean {
  return !!(event as (Event & { demo?: string | null }) | null)?.demo;
}

/**
 * The caller's own demo moment: they are its host and a member, it is live,
 * and sample guests have already taken photos. Calling it again returns the
 * demo that is still running instead of a new one. Throws `DemoLimitError`.
 */
export async function startDemo(name: string | null = null): Promise<Event> {
  const { data, error } = await untyped().rpc('start_demo', name ? { p_display_name: name } : {});
  if (error) {
    if (error.hint === 'demo_limit') throw new DemoLimitError();
    throw error;
  }
  // One row, whether the function returns `events` or `setof events`.
  const row = (Array.isArray(data) ? data[0] : data) as Event | null;
  if (!row?.id) throw new Error('The demo did not start');
  return row;
}

/** The host's "Develop now" (`end_event()`): the event, now developed. Host only. */
export async function endEvent(eventId: string): Promise<Event> {
  const { data, error } = await db().rpc('end_event', { p_event_id: eventId });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as Event | null;
  if (!row?.id) throw new Error('The film was not developed');
  return row;
}

/** Spend one frame. Idempotent per `photoId`; anything but the two refusals is retryable. */
export async function claimShot(eventId: string, photoId: string, takenAt: string) {
  const { data, error } = await db().rpc('claim_shot', {
    p_event_id: eventId,
    p_photo_id: photoId,
    p_taken_at: takenAt,
  });
  if (error) {
    if (error.hint === 'roll_empty') throw new RollEmptyError();
    if (error.hint === 'event_closed') throw new EventClosedError();
    throw error;
  }
  const row = data?.[0];
  if (!row) throw new Error('The shot was not recorded');
  return { shotsTaken: row.shots_taken, shotsLeft: row.shots_left ?? null };
}

export function photoPath(eventId: string, userId: string, photoId: string) {
  return `${eventId}/${userId}/${photoId}.jpg`;
}

export function thumbPath(eventId: string, userId: string, photoId: string) {
  return `${eventId}/${userId}/${photoId}_thumb.jpg`;
}

export async function uploadJpeg(path: string, body: Blob): Promise<void> {
  const { error } = await db()
    .storage.from(PHOTO_BUCKET)
    .upload(path, body, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
}

/**
 * The doors added on 2026-11-23 (`20261123000000_gallery_before_develop.sql`,
 * and `start_demo()`) are not in the generated types yet (they are copied from the app's
 * `types/database.ts`, regenerated there). Untyped until then.
 */
function untyped(): SupabaseClient {
  return db() as unknown as SupabaseClient;
}

/**
 * Attach the uploaded files. `blurhash` is the smudge others see before the
 * reveal; it is only a preview, so a server without the fourth argument yet
 * (PostgREST answers PGRST202, "no such function") gets the call without it.
 */
export async function markPhotoUploaded(photoId: string, width: number, height: number, blurhash: string | null = null) {
  const args = { p_photo_id: photoId, p_width: width, p_height: height };
  if (blurhash) {
    const { error } = await untyped().rpc('mark_photo_uploaded', { ...args, p_blurhash: blurhash });
    if (!error) return;
    if (error.code !== 'PGRST202') throw error;
  }
  const { error } = await db().rpc('mark_photo_uploaded', args);
  if (error) throw error;
}

/** One photo of the event as every member sees it before the reveal: no paths, no picture. */
export type GalleryPhoto = {
  id: string;
  user_id: string | null;
  width: number | null;
  height: number | null;
  /** The colour smudge; null while the upload is on its way or from an older client. */
  blurhash: string | null;
  status: 'pending' | 'uploaded' | 'failed';
  taken_at: string;
};

/** Every photo of the event, newest first, for members at any time (`event_gallery()`). */
export async function eventGallery(eventId: string): Promise<GalleryPhoto[]> {
  const { data, error } = await untyped().rpc('event_gallery', { p_event_id: eventId });
  if (error) throw error;
  return (data ?? []) as GalleryPhoto[];
}

/** Uploaded photos, oldest first. Before the reveal RLS returns only the caller's own. */
export async function listPhotos(eventId: string): Promise<Photo[]> {
  const { data, error } = await db()
    .from('photos')
    .select()
    .eq('event_id', eventId)
    .eq('status', 'uploaded')
    .order('taken_at');
  if (error) throw error;
  return data ?? [];
}

export async function signedUrls(paths: readonly string[], seconds = 3600) {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const { data, error } = await db()
    .storage.from(PHOTO_BUCKET)
    .createSignedUrls([...paths], seconds);
  if (error) throw error;
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  }
  return urls;
}

// ---------------------------------------------------------------------------
// The event image — mirrors `mobile/src/lib/event-cover.ts`
// ---------------------------------------------------------------------------

/**
 * The stock pictures, served from `public/shoot/` — copies of the app's
 * `assets/images/samples/sample-{1..6}.jpg`. Positions match the app's
 * `SAMPLE_PHOTOS`: `events.cover = 'sample-N'` is file N.
 */
export const SAMPLE_PHOTOS: readonly string[] = [1, 2, 3, 4, 5, 6].map((n) => `/shoot/sample-${n}.jpg`);

/**
 * What `events.cover = 'sample-N'` can name: the six above, and since the
 * app's 1.3.0 a seventh that is only ever chosen, never seeded.
 */
const COVER_PHOTOS: readonly string[] = [...SAMPLE_PHOTOS, '/shoot/sample-7.jpg'];

/** The app's `look-sample.jpg`, which its `LookPreview` draws by default. */
export const LOOK_SAMPLE = '/shoot/look-sample.jpg';

/** `count` stock pictures starting at a place seeded by `seed` — the app's `samplesFor`. */
export function samplesFor(seed: string, count = 3): string[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return Array.from({ length: count }, (_, i) => SAMPLE_PHOTOS[(hash + i) % SAMPLE_PHOTOS.length]);
}

export function coverPath(eventId: string): string {
  return `${eventId}/cover.jpg`;
}

/**
 * The picture to draw for an event (`events.cover`): null → a stock picture
 * seeded by the id, 'sample-N' → that one, 'upload' → the host's own photo,
 * signed (members may read it before the reveal). An upload that cannot be
 * signed falls back to the seeded stock picture, as in the app.
 */
export async function eventCoverUrl(event: Pick<Event, 'id' | 'cover'>): Promise<string> {
  const fallback = samplesFor(event.id, 1)[0];
  if (event.cover === 'upload') {
    try {
      const path = coverPath(event.id);
      return (await signedUrls([path])).get(path) ?? fallback;
    } catch {
      return fallback;
    }
  }
  const n = /^sample-(\d+)$/.exec(event.cover ?? '')?.[1];
  return (n && COVER_PHOTOS[Number(n) - 1]) || fallback;
}

/** The owner's own photo (or the host's moderation). Files first, then the row. */
export async function deletePhoto(photo: Photo): Promise<void> {
  const paths = [photo.storage_path, photo.thumb_path].filter((p): p is string => !!p);
  if (paths.length) {
    const { error } = await db().storage.from(PHOTO_BUCKET).remove(paths);
    if (error) throw error;
  }
  const { error } = await db().from('photos').delete().eq('id', photo.id);
  if (error) throw error;
}

export async function reportPhoto(photoId: string): Promise<void> {
  const { error } = await db().rpc('report_photo', { p_photo_id: photoId });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Missions — mirrors the guest half of `mobile/src/lib/missions.ts`
// ---------------------------------------------------------------------------

/** What a guest was dealt. `photoId` is the photo that fulfils it, if any. */
export type Mission = { id: string; body: string; personal: boolean; photoId: string | null };
export type MissionName = { id: string; name: string };

export class MissionNameTakenError extends Error {
  constructor() {
    super('Someone else is already using that name');
    this.name = 'MissionNameTakenError';
  }
}

/** The guest's missions. The first call while the event is live deals them; empty when off. */
export async function getMyMissions(eventId: string): Promise<Mission[]> {
  const { data, error } = await db().rpc('my_missions', { p_event_id: eventId });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.mission_id,
    body: row.body,
    personal: row.personal,
    photoId: row.photo_id,
  }));
}

/** "This photo was for that mission." Null: for none. Needs the photo's row (after the claim). */
export async function setPhotoMission(photoId: string, missionId: string | null): Promise<void> {
  const { error } = await db().rpc('set_photo_mission', {
    p_photo_id: photoId,
    p_mission_id: missionId ?? undefined,
  });
  if (error) throw error;
}

/** `photoId -> mission text`. RLS: your own photos' tags, everyone's once developed. */
export async function listPhotoMissions(eventId: string): Promise<Map<string, string>> {
  const { data, error } = await db()
    .from('member_missions')
    .select('photo_id, event_missions ( body )')
    .eq('event_id', eventId)
    .not('photo_id', 'is', null);
  if (error) throw error;
  const byPhoto = new Map<string, string>();
  for (const row of data ?? []) {
    const body = row.event_missions?.body;
    if (row.photo_id && body) byPhoto.set(row.photo_id, body);
  }
  return byPhoto;
}

/** The names the host listed for personal missions that nobody has claimed yet. */
export async function listUnclaimedNames(code: string): Promise<MissionName[]> {
  const { data, error } = await db().rpc('mission_people_for_invite', { p_invite_code: code });
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: row.person_id, name: row.name }));
}

/** "That's me." Refused with `taken`; `already_dealt` is ignored by the caller. */
export async function claimName(eventId: string, personId: string): Promise<void> {
  const { error } = await db().rpc('claim_mission_person', {
    p_event_id: eventId,
    p_person_id: personId,
  });
  if (error) {
    if (error.hint === 'taken') throw new MissionNameTakenError();
    throw error;
  }
}

/** The server refuses this tag for good: developed, not the guest's, no such photo. */
export function tagRefusedForGood(error: unknown): boolean {
  const e = error as { code?: string; hint?: string } | null;
  return e?.hint === 'event_closed' || e?.hint === 'not_yours' || e?.code === 'P0002';
}

/** The server answered (rather than being unreachable, which has an empty code). */
export function answeredByServer(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code.length > 0;
}

/**
 * A sentence for any failure. Supabase errors are plain objects, not `Error`s,
 * so `String(e)` would print "[object Object]".
 */
export function messageFor(e: unknown): string {
  if (e instanceof DemoLimitError) return e.message;
  if (e && typeof e === 'object') {
    const err = e as { hint?: string; code?: string; message?: string };
    if (err.hint === 'full') return 'This group is full. Ask the host to make room.';
    if (err.code === 'P0002') return 'This invite link does not work any more. Ask the host for a new one.';
    if (err.message && /fetch|network/i.test(err.message)) return 'No connection. Check your signal and try again.';
    if (err.message && /anonymous/i.test(err.message)) return 'Joining isn’t available right now.';
    if (err.message) return err.message;
  }
  return 'Something went wrong. Try again.';
}

// ---------------------------------------------------------------------------
// The invitation (1.3.0) — what a non-member may know before joining
// ---------------------------------------------------------------------------

export type InvitePreview = {
  event_id: string;
  name: string;
  host_name: string | null;
  look: FilmLook;
  cover: string | null;
  ends_at: string;
  roll_size: number | null;
  status: Event['status'];
  reveal_mode?: Event['reveal_mode'] | null;
  reveal_delay_hours?: number | null;
  starts_at?: string | null;
};

/**
 * `invite_preview(code)`: name, host, picture, end, roll — for the join form.
 * Null on a server without it, for a code that does not exist, or offline:
 * the form is then the plain one.
 */
export async function invitePreview(code: string): Promise<InvitePreview | null> {
  try {
    const { data, error } = await untyped().rpc('invite_preview', { p_invite_code: code });
    if (error) return null;
    const row = (Array.isArray(data) ? data[0] : data) as InvitePreview | null;
    return row?.event_id ? row : null;
  } catch {
    return null;
  }
}

/** A non-member may read `{event}/cover.jpg` (a policy of its own); else a stock picture. */
export function previewCoverUrl(preview: InvitePreview): Promise<string> {
  return eventCoverUrl({ id: preview.event_id, cover: preview.cover });
}

// ---------------------------------------------------------------------------
// The guest book (1.3.0) — polaroids and notes, visible to every member at once
// ---------------------------------------------------------------------------

export const GUESTBOOK_NOTE_MAX = 150;

export type GuestbookEntry = {
  id: string;
  userId: string;
  author: string | null;
  note: string | null;
  /** A signed URL, or null for a note without a picture. */
  photo: string | null;
  mine: boolean;
};

export type Guestbook = {
  entries: GuestbookEntry[];
  /** One polaroid and one note each (`add_guestbook_entry()` is the judge). */
  canPhoto: boolean;
  canNote: boolean;
};

type GuestbookRow = {
  id: string;
  user_id: string;
  note: string | null;
  has_photo: boolean;
  status: string;
  created_at: string;
};

/** `events.guestbook`; false on a server without the guest book. */
export function hasGuestbook(event: Event | null): boolean {
  return (event as (Event & { guestbook?: boolean | null }) | null)?.guestbook === true;
}

export function guestbookPath(eventId: string, entryId: string): string {
  return `${eventId}/guestbook/${entryId}.jpg`;
}

/** The whole book, newest first. Entries still uploading are left out. */
export async function loadGuestbook(eventId: string, userId: string): Promise<Guestbook> {
  const [{ data, error }, members] = await Promise.all([
    untyped().from('guestbook_entries').select('*').eq('event_id', eventId).order('created_at', { ascending: false }),
    listMembers(eventId),
  ]);
  if (error) throw error;
  const rows = (data ?? []) as GuestbookRow[];
  const ready = rows.filter((row) => row.status === 'ready');
  const urls = await signedUrls(ready.filter((row) => row.has_photo).map((row) => guestbookPath(eventId, row.id))).catch(
    () => new Map<string, string>()
  );
  const names = new Map(members.map((m) => [m.user_id, m.display_name]));
  const own = rows.filter((row) => row.user_id === userId);
  return {
    entries: ready.map((row) => ({
      id: row.id,
      userId: row.user_id,
      author: names.get(row.user_id) ?? null,
      note: row.note,
      photo: row.has_photo ? (urls.get(guestbookPath(eventId, row.id)) ?? null) : null,
      mine: row.user_id === userId,
    })),
    canPhoto: !own.some((row) => row.has_photo),
    canNote: !own.some((row) => !row.has_photo),
  };
}

/** A note, a picture, or both. A failed upload takes the entry back. */
export async function addGuestbookEntry(eventId: string, note: string, photo: { blob: Blob; size: number } | null) {
  const id = crypto.randomUUID();
  const text = note.trim();
  const { error } = await untyped().rpc('add_guestbook_entry', {
    p_event_id: eventId,
    p_entry_id: id,
    p_note: text.length > 0 ? text : null,
    p_has_photo: photo !== null,
  });
  if (error) throw error;
  if (!photo) return;
  try {
    await uploadJpeg(guestbookPath(eventId, id), photo.blob);
    const { error: marked } = await untyped().rpc('mark_guestbook_uploaded', {
      p_entry_id: id,
      p_width: photo.size,
      p_height: photo.size,
    });
    if (marked) throw marked;
  } catch (e) {
    await untyped().rpc('delete_guestbook_entry', { p_entry_id: id }).then(
      () => undefined,
      () => undefined
    );
    throw e;
  }
}

/** The author changes their words. */
export async function editGuestbookEntry(entryId: string, note: string): Promise<void> {
  const { error } = await untyped().rpc('edit_guestbook_entry', { p_entry_id: entryId, p_note: note.trim() });
  if (error) throw error;
}

/** The author takes an entry back; the host removes any. The file first, best effort. */
export async function deleteGuestbookEntry(eventId: string, entry: GuestbookEntry): Promise<void> {
  if (entry.photo) {
    await db().storage.from(PHOTO_BUCKET).remove([guestbookPath(eventId, entry.id)]).catch(() => undefined);
  }
  const { error } = await untyped().rpc('delete_guestbook_entry', { p_entry_id: entry.id });
  if (error) throw error;
}
