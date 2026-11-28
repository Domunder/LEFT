/**
 * Wedding moments for filming ads, in one real account on PRODUCTION
 * (the user's decision, 2026-11-28). Every row it makes is listed in
 * marketing/ad-content/prod-moments.json so `remove` can take it all out again.
 *
 *   node scripts/ad-moments.mjs prepare   # develop the photos, write the manifest + SQL
 *   (run marketing/ad-content/prod-moments.sql against production)
 *   node scripts/ad-moments.mjs add       # ADDITIONS: more moments/photos → prod-moments-add.sql
 *   node scripts/ad-moments.mjs upload    # originals, thumbnails and covers into the bucket (after add: only the new ones)
 *   node scripts/ad-moments.mjs remove    # delete the files; prints the SQL that deletes the rows
 *
 * Uploads use the project's secret key, fetched through the logged-in
 * Supabase CLI at run time and never written anywhere. Photos are the licensed
 * stock in marketing/stock/wedding/ (marketing/stock/LICENSES.md); each moment
 * is one photographer's shoot, so an album reads as one wedding.
 */
import { randomUUID } from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import { encode } from 'blurhash';
import { grade } from './lib/looks.mjs';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.join(web, '..');
const stock = path.join(root, 'marketing', 'stock', 'wedding');
const outDir = path.join(root, 'marketing', 'ad-content');
const filesDir = path.join(outDir, 'files'); // gitignored: the developed JPEGs
const manifestPath = path.join(outDir, 'prod-moments.json');
const sqlPath = path.join(outDir, 'prod-moments.sql');
const REF = 'ervrxomceqactmrqmkeq';
const URL = `https://${REF}.supabase.co`;
const OWNER = '29d49d24-b78d-4223-a83c-905c15921df0'; // Dominik (Apple)

/** A photo of a set by its Unsplash id, or any file by its path from the repo root. */
const shot = (set, id) => {
  if (id.includes('/')) return path.join(root, id);
  const dir = path.join(stock, ...set.split('/'));
  return path.join(dir, fs.readdirSync(dir).find((f) => f.includes(id)));
};

/**
 * [photo id in the set, hour taken, photographer]. 'me' is the owner.
 * Hours past 24 are after midnight.
 */
const MOMENTS = [
  {
    key: 'beach',
    name: 'Lena & Tom’s Wedding',
    set: 'couple-3',
    look: 'faded',
    day: '2026-08-22',
    tz: '+02:00',
    host: 'Lena',
    cover: '0DLXliLqFto',
    extras: ['Elif', 'Nico'],
    shots: [
      ['Xcb5iz3GvA8', 13, 'Mara'], ['VGloOzkWvqw', 14, 'Mara'], ['Fw-JZJ5zUE8', 15, 'me'],
      ['j_CYg5-JFaU', 15, 'Jonas'], ['e1HAnOK0K9k', 15, 'Sofia'], ['0DLXliLqFto', 16, 'Jonas'],
      ['BD36qZ9JpjQ', 16, 'Sofia'], ['Y5C5pV6Z8YE', 17, 'me'], ['TcfGaNQdT1o', 18, 'Paul'],
      ['h6SdPmIneqI', 18, 'me'], ['W2LbBWjn7cM', 19, 'Paul'], ['WU02RmRJAVg', 19, 'Sofia'],
    ],
  },
  {
    key: 'sunset',
    name: 'Sophie & Jan’s Wedding',
    set: 'couple-5',
    look: 'golden',
    day: '2026-09-26',
    tz: '+02:00',
    host: 'me',
    cover: 'L4zdv_4j_nk',
    extras: ['Ben', 'Lea', 'Tim'],
    shots: [
      ['6OJDidyfsd4', 13, 'Anna'], ['4r7Dupk5PJo', 13, 'Anna'], ['c42cd7zGrAY', 13, 'Anna'],
      ['9dir4I7sPQk', 14, 'Anna'], ['Lvu7bXRQAAg', 14, 'Lukas'], ['K5LvizMO0Js', 14, 'Lukas'],
      ['ckZ7z1Oe3fo', 14, 'Lukas'], ['TWaGman8Quw', 15, 'Mia'], ['lljv82wfEPs', 15, 'Mia'],
      ['233k7Ojb2sU', 16, 'me'], ['MI-kD5W0mG4', 16, 'Felix'], ['MOuoQnpBAcY', 17, 'Felix'],
      ['dgQRUaEh8ro', 17, 'Felix'], ['L27rR7WtM4A', 18, 'Clara'], ['997K7PrT3vo', 19, 'me'],
      ['H2moddhpTSU', 19, 'Clara'], ['L4zdv_4j_nk', 19, 'Clara'], ['Lq1yLlIZHlo', 20, 'me'],
      ['iUDFiMsBQIY', 20, 'Clara'],
    ],
  },
  {
    key: 'party',
    name: 'Maya & Leo’s Wedding',
    set: 'couple-6',
    look: 'chrome',
    day: '2026-10-24',
    tz: '+02:00',
    host: 'Maya',
    cover: '5FMhb0zNGhg',
    extras: ['Kai'],
    shots: [
      ['5FMhb0zNGhg', 17, 'Noah'], ['jAjpYilq0Hg', 18, 'Noah'], ['4LeV0qfZxYE', 18, 'Ella'],
      ['0CklaCuehpc', 22, 'Sam'], ['qwEooUOLnnU', 22, 'me'], ['9INtcavGkko', 23, 'Sam'],
      ['uzYkwD7s52Q', 24, 'Ella'], ['4-89Yaz4DcU', 25, 'Zoe'], ['mk_k0IEw7b0', 25, 'me'],
    ],
  },
  {
    // Running now: the owner's own frames are sharp, everyone else's a smudge.
    key: 'live',
    name: 'Clara & Ben’s Wedding',
    set: 'couple-1',
    look: 'golden',
    live: { endsAt: '2026-12-01T23:00:00+01:00' },
    host: 'me',
    cover: '8-pxW8ZIjkg',
    extras: ['Ida', 'Max'],
    // Hours here are minutes before now.
    shots: [
      ['MNuxT0atJvY', 190, 'Hanna'], ['FTSxqLlnGCY', 175, 'Elias'], ['_OhXLF-gEvE', 160, 'me'],
      ['Url4wn1Wr6I', 150, 'me'], ['Mb36ROBK_c4', 130, 'Hanna'], ['_QLRAMEfmeI', 115, 'Elias'],
      ['NtEag9ZP5hI', 95, 'me'], ['j1x49nfPS80', 80, 'Nora'], ['nKdH-rCz2pw', 60, 'Nora'],
      ['sAqePuUmaas', 45, 'Finn'], ['ufGsHcQYHYY', 30, 'Finn'], ['8-pxW8ZIjkg', 20, 'me'],
      ['unhC45iqYwg', 8, 'Nora'],
    ],
  },
];

/** Original (long edge ≤ 3600, JPEG 90) and thumbnail (1080, JPEG 78), graded. */
async function develop(file, look) {
  const meta = await sharp(file).rotate().metadata();
  const scale = Math.min(1, 3600 / Math.max(meta.width, meta.height));
  const width = Math.round(meta.width * scale);
  const height = Math.round(meta.height * scale);
  const { data } = await sharp(file).rotate().resize(width, height, { kernel: 'mitchell' }).removeAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  grade(data, width, height, look);
  const raw = { raw: { width, height, channels: 3 } };
  const original = await sharp(data, raw).jpeg({ quality: 90 }).toBuffer();
  const thumb = await sharp(data, raw).resize(1080, 1080, { fit: 'inside', kernel: 'mitchell' }).jpeg({ quality: 78 }).toBuffer();
  const small = await sharp(thumb).resize(32, 32, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const blurhash = encode(new Uint8ClampedArray(small.data), small.info.width, small.info.height, 4, 3);
  return { original, thumb, width, height, blurhash };
}

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replaceAll("'", "''")}'`);
const at = (day, tz, hour, minute) => {
  const d = new Date(`${day}T${String(hour % 24).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00${tz}`);
  if (hour >= 24) d.setUTCDate(d.getUTCDate() + 1);
  return d;
};

/** One moment: its photos developed into files/, its rows appended to `sql`. */
async function buildMoment(m, users, sql, now) {
  const eventId = randomUUID();
  const people = new Map([['me', OWNER]]);
  const person = (name) => {
    if (!people.has(name)) {
      const id = randomUUID();
      people.set(name, id);
      users.push({ id, name });
    }
    return people.get(name);
  };
  const hostId = person(m.host);
  const start = m.live ? new Date(now - 4 * 3600e3) : at(m.day, m.tz, 12, 0);
  const endsAt = m.live ? new Date(m.live.endsAt) : at(m.day, m.tz, 27, 0);
  const created = new Date(start.getTime() - 14 * 86400e3);

  const photos = [];
  for (const [id, when, who] of m.shots) {
    const userId = person(who);
    const photoId = randomUUID();
    const takenAt = m.live
      ? new Date(now - when * 60e3)
      : at(m.day, m.tz, when, Math.floor(Math.random() * 60));
    const { original, thumb, width, height, blurhash } = await develop(shot(m.set, id), m.look);
    const base = `${eventId}/${userId}/${photoId}`;
    fs.writeFileSync(path.join(filesDir, `${photoId}.jpg`), original);
    fs.writeFileSync(path.join(filesDir, `${photoId}_thumb.jpg`), thumb);
    photos.push({ photoId, userId, base, width, height, blurhash, takenAt, who });
    console.log(`  ${m.key} ${who}: ${id}`);
  }
  // The cover is the host's own photo, ungraded: the app draws it through the look.
  const cover = await sharp(shot(m.set, m.cover)).rotate()
    .resize(2000, 2000, { fit: 'inside', kernel: 'mitchell' }).jpeg({ quality: 85 }).toBuffer();
  fs.writeFileSync(path.join(filesDir, `${eventId}_cover.jpg`), cover);

  for (const extra of m.extras) person(extra);
  const firstShot = new Map();
  for (const p of photos) if (!firstShot.has(p.userId)) firstShot.set(p.userId, p.takenAt);

  sql.push(
    `insert into public.events (id, host_id, name, event_type, look, status, ends_at, max_members, roll_size, developed_at, created_at, cover)
     values (${q(eventId)}, ${q(hostId)}, ${q(m.name)}, 'wedding', ${q(m.look)}, ${m.live ? "'live'" : "'developed'"},
             ${q(endsAt.toISOString())}, 50, 24, ${m.live ? 'null' : q(endsAt.toISOString())}, ${q(created.toISOString())}, 'upload');`,
  );
  // The host's row comes from the trigger; everyone else joins in the first hour.
  let i = 0;
  for (const [name, userId] of people) {
    const shots = photos.filter((p) => p.userId === userId).length;
    if (!m.extras.includes(name) && shots === 0 && userId !== hostId) continue;
    const joined = new Date(Math.min(start.getTime() + i++ * 4 * 60e3, firstShot.get(userId)?.getTime() ?? Infinity) - 60e3);
    sql.push(
      `insert into public.event_members (event_id, user_id, display_name, role, shots_taken, joined_at)
       values (${q(eventId)}, ${q(userId)}, ${q(name === 'me' ? 'Dominik' : name)}, ${userId === hostId ? "'host'" : "'guest'"}, ${shots}, ${q(joined.toISOString())})
       on conflict (event_id, user_id) do update set shots_taken = excluded.shots_taken, joined_at = excluded.joined_at;`,
    );
  }
  for (const p of photos) {
    sql.push(
      `insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values (${q(p.photoId)}, ${q(eventId)}, ${q(p.userId)}, ${q(`${p.base}.jpg`)}, ${q(`${p.base}_thumb.jpg`)}, ${p.width}, ${p.height}, 'uploaded',
               ${q(p.takenAt.toISOString())}, ${q(p.takenAt.toISOString())}, ${q(p.blurhash)});`,
    );
  }
  return { key: m.key, id: eventId, name: m.name, photos: photos.map(({ photoId, base }) => ({ photoId, base })) };
}

async function prepare() {
  if (fs.existsSync(manifestPath)) throw new Error('prod-moments.json exists — run remove first, or delete it.');
  fs.mkdirSync(filesDir, { recursive: true });
  const now = Date.now();
  const users = []; // fake guests: { id, name }
  const events = [];
  const sql = ['begin;'];

  for (const m of MOMENTS) events.push(await buildMoment(m, users, sql, now));

  // Fake guests: anonymous users nobody can sign in as, tagged for removal.
  const userRows = users.map(({ id, name }) =>
    `(${q(id)}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', ${q(JSON.stringify({ name, left_ad_content: true }))}, now(), now(), true, '', '', '', '')`);
  sql.splice(1, 0,
    `insert into auth.users (id, instance_id, aud, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_anonymous, confirmation_token, recovery_token, email_change_token_new, email_change) values\n${userRows.join(',\n')};`);
  sql.push('commit;');

  fs.writeFileSync(sqlPath, sql.join('\n\n') + '\n');
  fs.writeFileSync(manifestPath, JSON.stringify({ project: REF, owner: OWNER, created: new Date(now).toISOString(), users, events }, null, 2) + '\n');
  console.log(`wrote ${path.relative(root, manifestPath)} and ${path.relative(root, sqlPath)}`);
}


/**
 * The second round (2026-11-28): an oldest copy of Sophie & Jan's photos under
 * other names, and more photos for Maya & Leo's party (the two left from that
 * shoot on Unsplash, then owned night shots with no other bride in them).
 * Sophie & Jan going live and Clara & Ben developing are SQL, not this script.
 */
const ADDITIONS = {
  moments: [
    {
      key: 'copy',
      name: 'Hannah & Luca’s Wedding',
      set: 'couple-5',
      look: 'golden',
      day: '2026-06-13',
      tz: '+02:00',
      host: 'Hannah',
      cover: '997K7PrT3vo',
      extras: ['Laura', 'Tobias'],
      shots: MOMENTS.find((m) => m.key === 'sunset').shots.map(([id, hour, who]) => [id, hour, ({
        Anna: 'Emma', Lukas: 'Moritz', Mia: 'Paula', Felix: 'David', Clara: 'Julia', me: 'me',
      })[who]]),
    },
  ],
  extend: [
    {
      key: 'party',
      set: 'couple-6',
      look: 'chrome',
      day: '2026-10-24',
      tz: '+02:00',
      shots: [
        ['web/src/assets/photos/wedding-toast.jpg', 19, 'Ella'],
        ['web/src/assets/photos/wedding-champagne.jpg', 19, 'Kai'],
        ['bdUwcOL8mGs', 20, 'Noah'],
        ['bYZu9oJSjzY', 21, 'me'],
        ['web/src/assets/photos/party-toast.jpg', 21, 'Liam'],
        ['web/src/assets/photos/grandpa-dance.jpg', 22, 'Kai'],
        ['web/src/assets/photos/party-dance.jpg', 23, 'Liam'],
        ['web/src/assets/photos/party-flash.jpg', 23, 'me'],
        ['web/src/assets/photos/wedding-mono.jpg', 24, 'Zoe'],
        ['web/src/assets/photos/wedding-night.jpg', 25, 'Ella'],
      ],
    },
  ],
};

/** Adds ADDITIONS to the manifest; writes prod-moments-add.sql; upload sends only the new files. */
async function add() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.pending?.length) throw new Error('Upload the pending files first.');
  const now = Date.now();
  const users = [];
  const sql = ['begin;'];
  const pending = [];
  for (const m of ADDITIONS.moments) {
    const event = await buildMoment(m, users, sql, now);
    manifest.events.push(event);
    pending.push(event.id);
  }
  const db = admin();
  for (const x of ADDITIONS.extend) {
    const event = manifest.events.find((e) => e.key === x.key);
    const { data: members, error } = await db.from('event_members').select('user_id, display_name').eq('event_id', event.id);
    if (error) throw new Error(error.message);
    const people = new Map(members.map((r) => [r.display_name, r.user_id]));
    people.set('me', OWNER);
    for (const [id, hour, who] of x.shots) {
      if (!people.has(who)) {
        const userId = randomUUID();
        people.set(who, userId);
        users.push({ id: userId, name: who });
        sql.push(`insert into public.event_members (event_id, user_id, display_name, role, joined_at)
       values (${q(event.id)}, ${q(userId)}, ${q(who)}, 'guest', ${q(at(x.day, x.tz, 13, 30).toISOString())});`);
      }
      const userId = people.get(who);
      const photoId = randomUUID();
      const takenAt = at(x.day, x.tz, hour, Math.floor(Math.random() * 60));
      const { original, thumb, width, height, blurhash } = await develop(shot(x.set, id), x.look);
      const base = `${event.id}/${userId}/${photoId}`;
      fs.writeFileSync(path.join(filesDir, `${photoId}.jpg`), original);
      fs.writeFileSync(path.join(filesDir, `${photoId}_thumb.jpg`), thumb);
      sql.push(`insert into public.photos (id, event_id, user_id, storage_path, thumb_path, width, height, status, taken_at, created_at, blurhash)
       values (${q(photoId)}, ${q(event.id)}, ${q(userId)}, ${q(`${base}.jpg`)}, ${q(`${base}_thumb.jpg`)}, ${width}, ${height}, 'uploaded',
               ${q(takenAt.toISOString())}, ${q(takenAt.toISOString())}, ${q(blurhash)});`);
      event.photos.push({ photoId, base, added: true });
      console.log(`  ${x.key} ${who}: ${id}`);
    }
    sql.push(`update public.event_members m set shots_taken = (select count(*) from public.photos p where p.event_id = m.event_id and p.user_id = m.user_id)
       where m.event_id = ${q(event.id)};`);
    pending.push(event.id);
  }
  if (users.length) {
    const rows = users.map(({ id, name }) =>
      `(${q(id)}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"anonymous","providers":["anonymous"]}', ${q(JSON.stringify({ name, left_ad_content: true }))}, now(), now(), true, '', '', '', '')`);
    sql.splice(1, 0, `insert into auth.users (id, instance_id, aud, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_anonymous, confirmation_token, recovery_token, email_change_token_new, email_change) values\n${rows.join(',\n')};`);
  }
  sql.push('commit;');
  manifest.users.push(...users);
  manifest.pending = pending;
  const addSql = path.join(outDir, 'prod-moments-add.sql');
  fs.writeFileSync(addSql, sql.join('\n\n') + '\n');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`wrote ${path.relative(root, addSql)}; pending upload: ${pending.length} event(s)`);
}

function admin() {
  const keys = JSON.parse(execSync(`npx supabase projects api-keys --project-ref ${REF} -o json`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
  // The legacy service_role JWT: storage refuses the new sb_secret_ key from supabase-js ("Invalid Compact JWS").
  const secret = keys.find((k) => k.name === 'service_role')?.api_key;
  if (!secret) throw new Error('No secret key from the Supabase CLI — run `npx supabase login`.');
  return createClient(URL, secret, { auth: { persistSession: false } });
}

async function upload() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const { pending } = manifest;
  const events = pending ? manifest.events.filter((e) => pending.includes(e.id)) : manifest.events;
  const db = admin();
  const put = async (p, file) => {
    const { error } = await db.storage.from('photos').upload(p, fs.readFileSync(path.join(filesDir, file)), { contentType: 'image/jpeg', upsert: true });
    if (error) throw new Error(`${p}: ${error.message}`);
  };
  for (const e of events) {
    const extended = pending && e.photos.some((p) => p.added);
    if (!extended) await put(`${e.id}/cover.jpg`, `${e.id}_cover.jpg`);
    for (const { photoId, base } of e.photos.filter((p) => !extended || p.added)) {
      await put(`${base}.jpg`, `${photoId}.jpg`);
      await put(`${base}_thumb.jpg`, `${photoId}_thumb.jpg`);
    }
    console.log(`  ${e.name}: uploaded`);
  }
  if (pending) {
    delete manifest.pending;
    for (const e of manifest.events) for (const p of e.photos) delete p.added;
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  }
  console.log('done');
}

async function remove() {
  const { events, users } = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const db = admin();
  for (const e of events) {
    const paths = [`${e.id}/cover.jpg`, ...e.photos.flatMap(({ base }) => [`${base}.jpg`, `${base}_thumb.jpg`])];
    const { error } = await db.storage.from('photos').remove(paths);
    if (error) throw new Error(`${e.name}: ${error.message}`);
    console.log(`  ${e.name}: files removed`);
  }
  console.log('\nNow run against production:\n');
  console.log(`delete from public.events where id in (${events.map((e) => q(e.id)).join(', ')});`);
  console.log(`delete from auth.users where id in (${users.map((u) => q(u.id)).join(', ')}) and raw_user_meta_data->>'left_ad_content' = 'true';`);
}

const mode = process.argv[2];
if (mode === 'prepare') await prepare();
else if (mode === 'add') await add();
else if (mode === 'upload') await upload();
else if (mode === 'remove') await remove();
else throw new Error('Usage: node scripts/ad-moments.mjs prepare|add|upload|remove');
