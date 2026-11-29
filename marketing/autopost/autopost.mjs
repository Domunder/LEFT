#!/usr/bin/env node
/**
 * Hands finished videos to Postiz, one per free posting slot.
 *
 *   node autopost.mjs accounts           the connected channels and their ids
 *   node autopost.mjs schedule --dry     show what would be scheduled, send nothing
 *   node autopost.mjs schedule           upload + schedule everything in inbox/
 *   node autopost.mjs status             what is scheduled, per account
 *
 * Put a finished video into inbox/{account}/, e.g. inbox/afterdark/07.mp4,
 * with its caption next to it as 07.txt (optional; the account's hashtags
 * from autopost.config.json are added under it). Files go out in name order.
 *
 * Each video gets the account's next free slot (`times` in the config, one
 * post per time per day, never sooner than 30 min from now). Per slot:
 *   TikTok     content_posting_method UPLOAD: the video lands in the TikTok
 *              app's inbox as a draft at that time. You add the sound, turn
 *              the AI label on and post it (TikTok discards it after 24 h).
 *   Instagram  published as a Reel at that time, with the caption.
 * Leave an id empty in the config to skip that platform for the account.
 *
 * A scheduled video moves to scheduled/{account}/ and is recorded in
 * state.json, so a second run never schedules it twice. Needs .env
 * (POSTIZ_URL, POSTIZ_API_KEY) and Postiz running (README.md).
 */
import { readFileSync, existsSync, readdirSync, mkdirSync, renameSync, writeFileSync, openAsBlob } from 'node:fs';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const INBOX = join(HERE, 'inbox');
const DONE = join(HERE, 'scheduled');
const STATE = join(HERE, 'state.json');
const MIN_LEAD_MS = 30 * 60 * 1000;
const TIKTOK_TITLE_MAX = 90;

const env = readEnv(join(HERE, '.env'));
const config = JSON.parse(readFileSync(join(HERE, 'autopost.config.json'), 'utf8'));
const [command = 'help', ...flags] = process.argv.slice(2);
const dry = flags.includes('--dry');

try {
  if (command === 'accounts') await listAccounts();
  else if (command === 'schedule') await schedule();
  else if (command === 'status') status();
  else console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
} catch (e) {
  console.error(`\n✗ ${e.message}`);
  process.exit(1);
}

// ---------------------------------------------------------------- commands

async function listAccounts() {
  const list = await api('GET', '/public/v1/integrations');
  if (!list.length) return console.log('No channels connected yet. Postiz → Add Channel.');
  for (const i of list) {
    const off = i.disabled ? '  (disabled)' : '';
    console.log(`${(i.identifier ?? i.providerIdentifier ?? '?').padEnd(22)} ${String(i.name).padEnd(28)} ${i.id}${off}`);
  }
  console.log('\nCopy the ids into autopost.config.json → accounts → {account} → tiktok / instagram.');
}

async function schedule() {
  const state = readState();
  const channels = dry ? null : await channelTypes();
  let total = 0;

  for (const [account, acc] of Object.entries(config.accounts)) {
    const videos = inboxVideos(account);
    if (!videos.length) continue;
    const targets = ['tiktok', 'instagram'].filter((p) => acc[p]);
    if (!targets.length) throw new Error(`${account}: no tiktok or instagram id in autopost.config.json`);
    if (!acc.times?.length) throw new Error(`${account}: no "times" in autopost.config.json`);

    const taken = new Set(state.posts.filter((p) => p.account === account).map((p) => p.date));
    let cursor = new Date(Date.now() + MIN_LEAD_MS);

    console.log(`\n${account} — ${videos.length} video(s) → ${targets.join(' + ')}`);
    for (const video of videos) {
      const slot = nextSlot(cursor, acc.times, taken);
      taken.add(slot.toISOString());
      cursor = new Date(slot.getTime() + 60_000);
      const caption = captionFor(video, acc.hashtags);
      console.log(`  ${basename(video.file).padEnd(16)} ${fmt(slot)}   ${firstLine(caption)}`);
      if (dry) continue;

      const media = await upload(video.file);
      const posts = targets.map((platform) => ({
        integration: { id: acc[platform] },
        value: [{ content: caption, image: [{ id: media.id, path: media.path }] }],
        settings: settingsFor(platform, channels.get(acc[platform]), caption),
      }));
      const created = await api('POST', '/public/v1/posts', {
        type: 'schedule',
        date: slot.toISOString(),
        shortLink: false,
        tags: [],
        posts,
      });

      const to = join(DONE, account);
      mkdirSync(to, { recursive: true });
      renameSync(video.file, join(to, basename(video.file)));
      if (video.captionFile) renameSync(video.captionFile, join(to, basename(video.captionFile)));
      state.posts.push({
        account,
        file: basename(video.file),
        date: slot.toISOString(),
        platforms: targets,
        postiz: created,
        at: new Date().toISOString(),
      });
      writeFileSync(STATE, JSON.stringify(state, null, 2) + '\n');
      total++;
    }
  }

  if (dry) console.log('\n--dry: nothing was sent.');
  else if (total) console.log(`\n✓ ${total} video(s) scheduled. Check them in Postiz → Calendar.`);
  else console.log('Nothing in inbox/.');
}

function status() {
  const { posts } = readState();
  const now = Date.now();
  for (const account of Object.keys(config.accounts)) {
    const mine = posts.filter((p) => p.account === account).sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = mine.filter((p) => Date.parse(p.date) > now);
    const waiting = inboxVideos(account).length;
    console.log(`\n${account}: ${upcoming.length} upcoming, ${mine.length - upcoming.length} past, ${waiting} in inbox`);
    for (const p of upcoming) console.log(`  ${fmt(new Date(p.date))}  ${p.file}  (${p.platforms.join(' + ')})`);
    if (upcoming.length) {
      const days = Math.ceil((Date.parse(upcoming.at(-1).date) - now) / 86_400_000);
      console.log(`  → queue runs out in ${days} day(s)`);
    }
  }
}

// ---------------------------------------------------------------- slots

/** The first time of day in `times` at or after `from` whose ISO date is not taken. */
function nextSlot(from, times, taken) {
  const sorted = [...times].sort();
  for (let day = 0; day < 3660; day++) {
    for (const t of sorted) {
      const [h, m] = t.split(':').map(Number);
      const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + day, h, m, 0, 0);
      if (d >= from && !taken.has(d.toISOString())) return d;
    }
  }
  throw new Error('no free slot in ten years');
}

// ---------------------------------------------------------------- posts

/** Postiz needs the provider's own settings object; its type comes from the channel. */
function settingsFor(platform, type, caption) {
  if (platform === 'tiktok') {
    return {
      __type: 'tiktok',
      title: firstLine(caption).slice(0, TIKTOK_TITLE_MAX),
      // Required by the API but discarded by TikTok in UPLOAD mode: the draft
      // is finished in the app (sound, AI label, privacy).
      privacy_level: 'PUBLIC_TO_EVERYONE',
      duet: false,
      stitch: false,
      comment: true,
      autoAddMusic: 'no',
      brand_content_toggle: false,
      brand_organic_toggle: false,
      video_made_with_ai: true,
      content_posting_method: 'UPLOAD',
    };
  }
  if (type !== 'instagram' && type !== 'instagram-standalone') {
    throw new Error(`the instagram id points to a "${type}" channel`);
  }
  return { __type: type, post_type: 'post', is_trial_reel: false, collaborators: [] };
}

async function channelTypes() {
  const list = await api('GET', '/public/v1/integrations');
  const map = new Map(list.map((i) => [i.id, i.identifier ?? i.providerIdentifier]));
  for (const [account, acc] of Object.entries(config.accounts)) {
    for (const p of ['tiktok', 'instagram']) {
      if (acc[p] && !map.has(acc[p])) {
        throw new Error(`${account}.${p}: no Postiz channel with id ${acc[p]} (node autopost.mjs accounts)`);
      }
    }
  }
  return map;
}

async function upload(file) {
  const form = new FormData();
  form.append('file', await openAsBlob(file, { type: 'video/mp4' }), basename(file));
  const media = await api('POST', '/public/v1/upload', form);
  if (!media?.id || !media?.path) throw new Error(`upload of ${basename(file)} returned ${JSON.stringify(media)}`);
  return media;
}

// ---------------------------------------------------------------- inbox

function inboxVideos(account) {
  const dir = join(INBOX, account);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => extname(f).toLowerCase() === '.mp4')
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => {
      const captionFile = join(dir, basename(f, extname(f)) + '.txt');
      return { file: join(dir, f), captionFile: existsSync(captionFile) ? captionFile : null };
    });
}

function captionFor(video, hashtags) {
  const text = video.captionFile ? readFileSync(video.captionFile, 'utf8').trim() : '';
  return [text, hashtags?.trim()].filter(Boolean).join('\n\n');
}

// ---------------------------------------------------------------- plumbing

async function api(method, path, body) {
  const base = env.POSTIZ_URL?.replace(/\/$/, '');
  if (!base || !env.POSTIZ_API_KEY) throw new Error('POSTIZ_URL and POSTIZ_API_KEY must be set in .env');
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${base}/api${path}`, {
      method,
      headers: { Authorization: env.POSTIZ_API_KEY, ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (e) {
    throw new Error(`cannot reach Postiz at ${base} — are Docker and the tunnel running? (${e.cause?.code ?? e.message})`);
  }
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
}

function readEnv(file) {
  if (!existsSync(file)) return { ...process.env };
  const out = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return { ...out, ...process.env };
}

function readState() {
  return existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { posts: [] };
}

function firstLine(s) {
  return s.split('\n')[0];
}

function fmt(d) {
  return d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
