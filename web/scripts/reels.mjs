/**
 * Bride on Film: selfie clips from the shot list, with the hook text burned in.
 *
 *   npm run reels -- 01 02          make videos 01 and 02
 *   npm run reels -- 01 --480       480P instead of 768P (cheaper, for tests)
 *   npm run reels -- 01 --force     make 01 again although it exists
 *   npm run reels -- 01 --dry       no API call: a grey test clip, to check the text
 *
 * The shot lists are every `marketing/posts/brideonfilm/shotlist-*.md`.
 * Per video: the persona's picture (`Personas - marketing/bride_on_film/{mara|juno|liv}.png`)
 * and the prompt go to MiniMax-H3-Lite in reference mode (9:16, 5 s, no
 * sound). The clip lands in `Personas - marketing/bride_on_film/{id}/`:
 *   clean.mp4    the clip as generated
 *   {id}.mp4     1080x1920, hook text on it, light grain — ready for CapCut
 *   caption.txt  caption, hashtags, the second line for the app part, what to record
 *
 * The task id is kept in `task.json`, so a run that stopped while waiting picks
 * the same task up again instead of paying for a new one.
 *
 * MINIMAX_API_KEY in ../marketing/.env (gitignored).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shotLists = path.join(root, 'marketing', 'posts', 'brideonfilm'); // every shotlist-*.md
const personas = path.join(root, 'Personas - marketing', 'bride_on_film');
const API = 'https://api.minimax.io';
const MODEL = 'MiniMax-H3-Lite';
const SECONDS = 5;
const CARD_SECONDS = 4; // the QR-card clips: no persona, text-to-video
const secondsOf = (shot) => (shot.character === 'card' ? CARD_SECONDS : SECONDS);

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const ids = args.filter((a) => !a.startsWith('--')).map((a) => a.padStart(2, '0'));
const resolution = flags.has('--480') ? '480P' : '768P';
const dry = flags.has('--dry');
if (!ids.length) {
  console.error('Which videos? e.g. npm run reels -- 01 02');
  process.exit(1);
}

const key = (() => {
  if (dry) return '';
  const env = path.join(root, 'marketing', '.env');
  const k = existsSync(env) && /^MINIMAX_API_KEY=(.+)$/m.exec(readFileSync(env, 'utf8'))?.[1].trim();
  if (!k) throw new Error('MINIMAX_API_KEY is missing in marketing/.env');
  return k;
})();

// ---------- the shot list ----------

function parseShotList() {
  const blocks = (text) => [...text.matchAll(/```\n([\s\S]*?)\n```/g)].map((m) => m[1].trim());
  const shots = new Map();
  for (const file of readdirSync(shotLists).filter((f) => /^shotlist-.*\.md$/.test(f)).sort()) {
    const md = readFileSync(path.join(shotLists, file), 'utf8').replace(/\r\n/g, '\n');
    const hashtags = blocks(md.split(/\n## (?=\d\d · )/)[0]).find((b) => b.startsWith('#')) ?? '';
    for (const part of md.split(/\n## (?=\d\d · )/).slice(1)) {
      const [head] = part.split('\n');
      const [id, character, mood] = head.split(' · ').map((s) => s.trim());
      const section = (name) => part.split(`**${name}**`)[1] ?? '';
      const [hook, appLine] = blocks(section('Text on the video'));
      shots.set(id, {
        id,
        character: character.toLowerCase(),
        mood,
        prompt: blocks(section('Prompt'))[0],
        hook,
        appLine,
        caption: blocks(section('Caption'))[0],
        app: /\*\*App:\*\* (.+)/.exec(part)?.[1] ?? '',
        music: /\*\*Music:\*\* (.+)/.exec(part)?.[1] ?? '',
        hashtags,
      });
    }
  }
  return shots;
}

// ---------- MiniMax ----------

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

async function referenceImage(character) {
  const file = path.join(personas, `${character}.png`);
  if (!existsSync(file)) throw new Error(`Missing persona picture: ${file}`);
  const jpg = await sharp(file).resize(1024, 1024, { fit: 'inside' }).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

async function generate(shot, dir) {
  const taskFile = path.join(dir, 'task.json');
  let task = existsSync(taskFile) ? JSON.parse(readFileSync(taskFile, 'utf8')) : null;
  if (!task || flags.has('--force')) {
    const { task_id } = await api('POST', '/v2/video_generation', {
      model: MODEL,
      content: [
        { type: 'text', text: shot.prompt },
        ...(shot.character === 'card'
          ? []
          : [{ type: 'image_url', image_url: { url: await referenceImage(shot.character) }, role: 'reference_image' }]),
      ],
      resolution,
      duration: secondsOf(shot),
      ratio: '9:16',
      generate_audio: true, // her "oh" / "wow" and the room; music goes on top when posting
    });
    task = { task_id, resolution, created: new Date().toISOString() };
    writeFileSync(taskFile, JSON.stringify(task, null, 2));
    console.log(`  ${shot.id}: task ${task_id} (${MODEL}, ${resolution})`);
  } else {
    console.log(`  ${shot.id}: waiting for task ${task.task_id} from an earlier run`);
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
      throw new Error(`${shot.id}: ${t.status} — ${t.error?.message ?? 'no reason given'} (${t.error?.code ?? ''})`);
    }
    process.stdout.write(`  ${shot.id}: ${t.status}…\r`);
    await new Promise((r) => setTimeout(r, 10_000));
  }
}

function dryClip(dir) {
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=0x6b625a:s=480x854:d=${SECONDS}`, path.join(dir, 'clean.mp4')]);
}

// ---------- text on the clip ----------

/** Breaks the hook into lines of at most ~26 characters, like TikTok's own text. */
function wrap(text, max = 26) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function finish(shot, dir) {
  // ffmpeg's filter syntax and Windows paths do not mix: work in a temp folder
  // with plain relative names.
  const work = path.join(tmpdir(), `left-reel-${shot.id}`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work);
  copyFileSync('C:/Windows/Fonts/arialbd.ttf', path.join(work, 'font.ttf'));
  copyFileSync(path.join(dir, 'clean.mp4'), path.join(work, 'in.mp4'));

  const lines = wrap(shot.hook);
  const size = 54;
  const lead = Math.round(size * 1.3);
  // Selfies: block centred at 60 %, clear of the bottom 320 px. Cards: at 22 %,
  // above the card, so the card's own words stay readable.
  const top = Math.round(1920 * (shot.character === 'card' ? 0.22 : 0.6) - (lines.length * lead) / 2);
  const text = lines.map((l, i) => {
    writeFileSync(path.join(work, `l${i}.txt`), l);
    return `drawtext=fontfile=font.ttf:textfile=l${i}.txt:fontsize=${size}:fontcolor=white:borderw=4:bordercolor=black@0.85:x=(w-text_w)/2:y=${top + i * lead}`;
  });
  const filters = [
    'scale=1080:1920:force_original_aspect_ratio=increase:flags=bicubic', 'crop=1080:1920', 'setsar=1', // 768P comes as 4:7: fill and trim, never stretch
    'gblur=sigma=0.7', // a touch softer: hides the AI-crisp look
    'noise=alls=9:allf=t', // light grain
    ...text,
  ].join(',');

  execFileSync(
    ffmpeg,
    ['-y', '-loglevel', 'error', '-i', 'in.mp4', '-t', String(secondsOf(shot)), '-vf', filters, '-c:a', 'aac', '-b:a', '128k',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-maxrate', '10M', '-bufsize', '20M', /* grain bloats files: cap the rate */ '-pix_fmt', 'yuv420p', 'out.mp4'],
    { cwd: work },
  );
  copyFileSync(path.join(work, 'out.mp4'), path.join(dir, `${shot.id}.mp4`));
  rmSync(work, { recursive: true, force: true });

  writeFileSync(
    path.join(dir, 'caption.txt'),
    [
      `${shot.id} · ${shot.character} · ${shot.mood}`,
      '',
      '— Caption (paste under the post)',
      shot.caption,
      '',
      shot.hashtags,
      '',
      '— Text over the app part',
      shot.appLine,
      '',
      '— App recording',
      shot.app,
      '',
      '— Music (commercial sounds only)',
      shot.music,
      '',
      '— When posting',
      'Turn the AI-generated content label on.',
      '',
    ].join('\n'),
  );
}

// ---------- run ----------

const shots = parseShotList();
let failed = 0;
for (const id of ids) {
  const shot = shots.get(id);
  if (!shot) {
    console.error(`  ${id}: not in the shot list`);
    failed++;
    continue;
  }
  const dir = path.join(personas, id);
  mkdirSync(dir, { recursive: true });
  if (existsSync(path.join(dir, `${id}.mp4`)) && !flags.has('--force') && !dry) {
    console.log(`  ${id}: already made (--force to make it again)`);
    continue;
  }
  try {
    if (dry) dryClip(dir);
    else if (!existsSync(path.join(dir, 'clean.mp4')) || flags.has('--force')) await generate(shot, dir);
    finish(shot, dir);
    console.log(`  ${id}: done → Personas - marketing/bride_on_film/${id}/${id}.mp4`);
  } catch (e) {
    console.error(`  ${id}: ${e.message}`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
