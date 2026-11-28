/**
 * left.afterdark: the wake-up reels. A picture from `Personas - marketing/afterdark/`
 * becomes a 5 s clip (MiniMax-H3-Lite, first-frame mode: the scene stays as
 * drawn), silent, with the hook text burned in at the top.
 *
 *   npm run wakeup-reels -- 01 02        these clips
 *   npm run wakeup-reels -- all          all 30
 *   npm run wakeup-reels -- 01 --480     480P (cheaper, for tests)
 *   npm run wakeup-reels -- 01 --force   make it again
 *   npm run wakeup-reels -- 01 --dry     no API call: a still of the picture, to check the text
 *
 * The list is `marketing/posts/afterdark/wakeup-reels.md`. Output in
 * `Personas - marketing/afterdark/{NN}/`: clean.mp4, {NN}.mp4, caption.txt.
 * The task id is kept in task.json, so a run that stopped picks it up again.
 * MINIMAX_API_KEY in ../marketing/.env.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const listFile = path.join(root, 'marketing', 'posts', 'afterdark', 'wakeup-reels.md');
const base = path.join(root, 'Personas - marketing', 'afterdark');
const API = 'https://api.minimax.io';
const MODEL = 'MiniMax-H3-Lite';
const SECONDS = 5; // only the reaction; the LEFT part is added afterwards
const PARALLEL = 3;

// Goes after every clip's own action.
const STYLE = 'Static hidden camera filming from a corner, the camera does not move at all. Keep the scene, the person, the face, the clothes and the light exactly as in the first frame. Nobody speaks: no talking, no lip movement as if speaking, a silent reaction only, shown with the face and body. The phone screen always faces the person, never the camera. Small, natural, realistic movements, a bit slow and sleepy, like a real person the morning after a party. Real phone video quality, slight grain, not cinematic, not smooth. No text, no subtitles, no logos.';
// Clips marked `scene` in the list have no picture: text-to-video, Project X / Hangover chaos.
const SCENE_STYLE = 'The morning after a wild house party, Project X and The Hangover style chaos all around, the person has no idea how they got there. Filmed by a hidden camera from a corner or a high angle, static, the camera does not move at all, vertical 9:16. An ordinary-looking invented person in their twenties, natural skin, messy hair, not a model, not a celebrity. Nobody speaks: no talking, no lip movement as if speaking, a silent reaction only, shown with the face and body. The phone screen always faces the person, never the camera. Small, natural, realistic movements, a bit slow and sleepy. Real amateur video quality, slight grain, uneven light, not cinematic, not smooth. No text, no subtitles, no logos.';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const resolution = flags.has('--480') ? '480P' : '768P';
const dry = flags.has('--dry');

const md = readFileSync(listFile, 'utf8').replace(/\r\n/g, '\n');
const block = (text) => /```\n([\s\S]*?)\n```/.exec(text)?.[1].trim() ?? '';
const hashtags = block(md.split(/\n## (?=\d\d · )/)[0].split('Hashtags')[1] ?? '');
const clips = new Map(md.split(/\n## (?=\d\d · )/).slice(1).map((part) => {
  const [id, picture, reaction] = part.split('\n')[0].split(' · ').map((s) => s.trim());
  const section = (name) => block(part.split(`**${name}**`)[1] ?? '');
  return [id, { id, picture, reaction, prompt: section('Prompt'), hook: section('Text on the video'), caption: section('Caption') }];
}));

const wanted = args.filter((a) => !a.startsWith('--'));
const ids = wanted.includes('all') ? [...clips.keys()] : wanted.map((a) => a.padStart(2, '0'));
if (!ids.length) {
  console.error('Which clips? e.g. npm run wakeup-reels -- 01 02   or   all');
  process.exit(1);
}

const key = (() => {
  if (dry) return '';
  const env = path.join(root, 'marketing', '.env');
  const k = existsSync(env) && /^MINIMAX_API_KEY=(.+)$/m.exec(readFileSync(env, 'utf8'))?.[1].trim();
  if (!k) throw new Error('MINIMAX_API_KEY is missing in marketing/.env');
  return k;
})();

async function api(method, url, body) {
  const res = await fetch(API + url, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`MiniMax ${res.status}: ${json.error?.message ?? JSON.stringify(json)}`);
  return json;
}

async function firstFrame(picture) {
  const file = path.join(base, `${picture}.jpg`);
  if (!existsSync(file)) throw new Error(`Missing picture: ${file}`);
  const jpg = await sharp(file).jpeg({ quality: 90 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

async function generate(clip, dir) {
  const taskFile = path.join(dir, 'task.json');
  let task = existsSync(taskFile) ? JSON.parse(readFileSync(taskFile, 'utf8')) : null;
  if (!task || flags.has('--force')) {
    const { task_id } = await api('POST', '/v2/video_generation', {
      model: MODEL,
      content: [
        ...(clip.picture === 'scene'
          ? [{ type: 'text', text: `${clip.prompt} ${SCENE_STYLE}` }]
          : [
            { type: 'text', text: `${clip.prompt} ${STYLE}` },
            { type: 'image_url', image_url: { url: await firstFrame(clip.picture) }, role: 'first_frame' },
          ]),
      ],
      resolution,
      duration: SECONDS,
      ratio: '9:16',
      generate_audio: false, // nobody talks; the music comes when posting
    });
    task = { task_id, resolution, created: new Date().toISOString() };
    writeFileSync(taskFile, JSON.stringify(task, null, 2));
    console.log(`  ${clip.id}: task ${task_id}`);
  }
  for (;;) {
    const { task: t } = await api('GET', `/v2/query/video_generation/${task.task_id}`);
    if (t.status === 'succeeded') {
      const res = await fetch(t.content.url);
      if (!res.ok) throw new Error(`Download failed: ${res.status}`);
      writeFileSync(path.join(dir, 'clean.mp4'), Buffer.from(await res.arrayBuffer()));
      return;
    }
    if (t.status === 'failed' || t.status === 'cancelled') {
      rmSync(taskFile);
      throw new Error(`${t.status} — ${t.error?.message ?? 'no reason given'} (${t.error?.code ?? ''})`);
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
}

function wrap(text, max = 24) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && `${line} ${word}`.length > max) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function finish(clip, dir) {
  const work = path.join(tmpdir(), `left-wakeup-${clip.id}`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work);
  copyFileSync('C:/Windows/Fonts/arialbd.ttf', path.join(work, 'font.ttf'));
  const input = dry ? ['-loop', '1', '-t', String(SECONDS), '-i', 'in.jpg'] : ['-i', 'in.mp4'];
  copyFileSync(dry ? path.join(base, `${clip.picture}.jpg`) : path.join(dir, 'clean.mp4'), path.join(work, dry ? 'in.jpg' : 'in.mp4'));

  const lines = wrap(clip.hook);
  const size = 56;
  const lead = Math.round(size * 1.3);
  const top = 300; // under the app's top bar, over the scene
  const text = lines.map((l, i) => {
    writeFileSync(path.join(work, `l${i}.txt`), l);
    return `drawtext=fontfile=font.ttf:textfile=l${i}.txt:fontsize=${size}:fontcolor=white:borderw=5:bordercolor=black@0.85:x=(w-text_w)/2:y=${top + i * lead}`;
  });
  const filters = [
    'scale=1080:1920:force_original_aspect_ratio=increase:flags=bicubic', 'crop=1080:1920', 'setsar=1',
    'gblur=sigma=0.6', 'noise=alls=8:allf=t', ...text,
  ].join(',');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...input, '-t', String(SECONDS), '-vf', filters, '-an',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', 'out.mp4'], { cwd: work });
  copyFileSync(path.join(work, 'out.mp4'), path.join(dir, `${clip.id}.mp4`));
  rmSync(work, { recursive: true, force: true });

  writeFileSync(path.join(dir, 'caption.txt'), [
    `${clip.id} · ${clip.picture} · ${clip.reaction}`,
    '',
    '— Text on the video',
    clip.hook,
    '',
    '— Caption (paste under the post)',
    clip.caption,
    '',
    hashtags,
    '',
    '— Then',
    'Add the LEFT part (app recording + end card) and a sound from the commercial library.',
    'Turn the AI-generated content label on.',
    '',
  ].join('\n'));
}

let failed = 0;
async function run(id) {
  const clip = clips.get(id);
  if (!clip) { console.error(`  ${id}: not in the list`); failed++; return; }
  const dir = path.join(base, id);
  mkdirSync(dir, { recursive: true });
  if (existsSync(path.join(dir, `${id}.mp4`)) && !flags.has('--force') && !dry) { console.log(`  ${id}: already made`); return; }
  try {
    if (!dry && (!existsSync(path.join(dir, 'clean.mp4')) || flags.has('--force'))) await generate(clip, dir);
    finish(clip, dir);
    console.log(`  ${id}: done → afterdark/${id}/${id}.mp4`);
  } catch (e) {
    console.error(`  ${id}: FAILED — ${e.message}`);
    failed++;
  }
}
const queue = [...ids];
await Promise.all(Array.from({ length: PARALLEL }, async () => { while (queue.length) await run(queue.shift()); }));
console.log(failed ? `${failed} failed` : 'all done');
process.exit(failed ? 1 : 0);
