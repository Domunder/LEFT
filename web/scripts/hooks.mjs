/**
 * Phase A of marketing/plans/tiktok-60.md: the 5 s face clips (MiniMax-H3-Lite), then
 * three frames from each, made to look like phone photos. A slideshow uses one frame as
 * slide 1, a video the clip itself.
 *
 *   node scripts/hooks.mjs all              every clip that has no frames yet
 *   node scripts/hooks.mjs mara-01 juno-03  these clips
 *   node scripts/hooks.mjs mara-01 --force  make mara-01 again (a new paid task)
 *   node scripts/hooks.mjs sheet            contact sheets only
 *
 * Clips: CLIPS in marketing/posts/tiktok-60/posts.mjs. Output: `Personas - marketing/tiktok-60/clips/{id}/`
 *   clean.mp4  the clip · frame-1..3.jpg  1080x1920 phone-look stills · task.json (resume)
 * Contact sheets (the faces of each account): `Personas - marketing/tiktok-60/sheet-{account}.jpg`.
 * MINIMAX_API_KEY in marketing/.env.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const personas = path.join(root, 'Personas - marketing', 'bride_on_film');
const outRoot = path.join(root, 'Personas - marketing', 'tiktok-60');
const { CLIPS, FACES } = await import(pathToFileURL(path.join(root, 'marketing', 'posts', 'tiktok-60', 'posts.mjs')).href);
const clipsDir = path.join(outRoot, 'clips');
const API = 'https://api.minimax.io';
const key = /^MINIMAX_API_KEY=(.+)$/m.exec(readFileSync(path.join(root, 'marketing', '.env'), 'utf8'))?.[1].trim();
if (!key) throw new Error('MINIMAX_API_KEY is missing in marketing/.env');
const PARALLEL = 3;
const FRAMES = ['0.6', '2.4', '4.2'];

const STYLE =
  'Real phone front-camera quality: slightly soft, a little noise, natural skin with pores, redness and small blemishes, ' +
  'flyaway hair, imperfect background. Not cinematic, no beauty filter, not a model. Subtle, natural movement, no talking.';

function promptOf(p) {
  return `Selfie video. The same woman, holding the phone at arm's length, slightly shaky and off-centre. ${p.scene}. ` +
    `${p.act[0].toUpperCase()}${p.act.slice(1)}. ${STYLE}`;
}

async function api(method, url, body) {
  const res = await fetch(API + url, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.base_resp && json.base_resp.status_code !== 0))
    throw new Error(`MiniMax ${res.status}: ${JSON.stringify(json.base_resp ?? json.error ?? json)}`);
  return json;
}

const refs = {};
async function ref(persona) {
  refs[persona] ??= (await sharp(path.join(personas, `${persona}.png`)).resize(1024, 1024, { fit: 'inside' }).jpeg({ quality: 88 }).toBuffer()).toString('base64');
  return `data:image/jpeg;base64,${refs[persona]}`;
}

/** Up to 1080x1920, a little less colour, a cool cast, noise, soft, two rounds of JPEG. */
async function phoneify(input, output) {
  const W = 1080, H = 1920;
  const base = await sharp(input).resize(W, H, { fit: 'cover' }).modulate({ saturation: 0.92, brightness: 1.02 })
    .recomb([[0.97, 0.02, 0.01], [0.01, 0.98, 0.01], [0.0, 0.02, 1.0]]).blur(0.6).toBuffer();
  const noise = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = 128 + Math.round((Math.random() + Math.random() + Math.random() - 1.5) * 60);
    noise[i * 4] = noise[i * 4 + 1] = noise[i * 4 + 2] = v;
    noise[i * 4 + 3] = 30;
  }
  const grained = await sharp(base).composite([{ input: noise, raw: { width: W, height: H, channels: 4 }, blend: 'overlay' }])
    .jpeg({ quality: 72 }).toBuffer();
  await sharp(grained).jpeg({ quality: 82 }).toFile(output);
}

async function make(p, force) {
  const dir = path.join(clipsDir, p.id);
  mkdirSync(dir, { recursive: true });
  const clip = path.join(dir, 'clean.mp4');
  const taskFile = path.join(dir, 'task.json');
  if (force) { rmSync(clip, { force: true }); rmSync(taskFile, { force: true }); }
  if (p.test && !existsSync(clip)) {
    // A selfie clip of 2026-11-21: copied, no API call.
    copyFileSync(path.join(root, 'Personas - marketing', p.test, 'clean.mp4'), clip);
  }
  if (!existsSync(clip)) {
    let task_id = existsSync(taskFile) ? JSON.parse(readFileSync(taskFile, 'utf8')).task_id : null;
    if (!task_id) {
      const prompt = promptOf(p);
      ({ task_id } = await api('POST', '/v2/video_generation', {
        model: 'MiniMax-H3-Lite',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: await ref(p.persona) }, role: 'reference_image' },
        ],
        resolution: '768P',
        duration: 5,
        ratio: '9:16',
        generate_audio: true,
      }));
      writeFileSync(taskFile, JSON.stringify({ task_id, prompt, created: new Date().toISOString() }, null, 2));
      console.log(`${p.id}: task ${task_id}`);
    }
    for (;;) {
      const { task: t } = await api('GET', `/v2/query/video_generation/${task_id}`);
      if (t.status === 'succeeded') {
        const res = await fetch(t.content.url);
        if (!res.ok) throw new Error(`${p.id}: download ${res.status}`);
        writeFileSync(clip, Buffer.from(await res.arrayBuffer()));
        break;
      }
      if (t.status === 'failed' || t.status === 'cancelled') {
        rmSync(taskFile);
        throw new Error(`${p.id}: ${t.status} ${JSON.stringify(t.error ?? {})}`);
      }
      await new Promise((r) => setTimeout(r, 10_000));
    }
  }
  for (const [i, t] of FRAMES.entries()) {
    const raw = path.join(dir, `raw-${i + 1}.png`);
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', t, '-i', clip, '-frames:v', '1', raw]);
    await phoneify(raw, path.join(dir, `frame-${i + 1}.jpg`));
    rmSync(raw);
  }
  console.log(`${p.id}: done`);
}

/** One sheet per account: its faces' clips, two to a row, three frames each, the id written on the first. */
async function sheets() {
  for (const account of ['brideonfilm', 'afterdark']) {
    const posts = CLIPS.filter((c) => FACES[account].includes(c.persona) && existsSync(path.join(clipsDir, c.id, 'frame-1.jpg')));
    if (!posts.length) continue;
    const w = 180, h = 320, cols = 6; // two posts (3 frames each) per row
    const rows = Math.ceil(posts.length / 2);
    const tiles = [];
    for (const [n, p] of posts.entries()) {
      for (let f = 0; f < 3; f++) {
        const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${f === 0 ? `<rect width="96" height="30" fill="#000"/><text x="8" y="22" font-family="Arial" font-size="20" fill="#fff">${p.id}</text>` : ''}</svg>`);
        const img = await sharp(path.join(clipsDir, p.id, `frame-${f + 1}.jpg`)).resize(w, h).composite([{ input: label }]).toBuffer();
        tiles.push({ input: img, left: ((n % 2) * 3 + f) * w, top: Math.floor(n / 2) * h });
      }
    }
    const file = path.join(outRoot, `sheet-${account}.jpg`);
    await sharp({ create: { width: cols * w, height: rows * h, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 80 }).toFile(file);
    console.log(`sheet: ${file}`);
  }
}

const args = process.argv.slice(2);
const force = args.includes('--force');
const ids = args.filter((a) => !a.startsWith('--'));
if (ids[0] !== 'sheet') {
  const todo = ids[0] === 'all'
    ? CLIPS.filter((c) => !existsSync(path.join(clipsDir, c.id, 'frame-3.jpg')))
    : CLIPS.filter((c) => ids.includes(c.id));
  const failed = [];
  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < todo.length) {
      const p = todo[next++];
      try { await make(p, force); } catch (e) { failed.push(p.id); console.error(String(e.message ?? e)); }
    }
  }));
  if (failed.length) console.log(`failed: ${failed.join(' ')}`);
}
await sheets();
