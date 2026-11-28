/**
 * Bride on Film: the finished shorts. Each one is
 *   persona selfie (NN.mp4, hook burned in, with sound)
 *   → a QR-card clip (31–35, with sound)
 *   → 2–3 recordings of the real app (muted, the post's second line on the first)
 *   → an ending: the App Store page, the home screen, or the LEFT end card (muted).
 *
 *   npm run shorts            all of PLAN
 *   npm run shorts -- 01 05   only these
 *
 * Wedding shorts show only wedding footage (Lena & Tom, "My wedding"):
 * no clip where the Moments list puts Lisbon or the birthday in view.
 *
 * Reads `Personas - marketing/bride_on_film/{NN}/{NN}.mp4` and `caption.txt`, the app
 * recordings in `Personas - marketing/bride_on_film/LEFT App/`, writes
 * `Personas - marketing/bride_on_film/{NN}/short-{NN}.mp4` (next to post.txt). 1080x1920, 30 fps.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const base = path.join(root, 'Personas - marketing', 'bride_on_film');
const app = path.join(base, 'LEFT App');

/** [file in LEFT App/, start s, length s of source, speed] */
const A = {
  camera: ['camera-shooting-7-to-4-left.MOV', 0, 4.9, 1],
  cameraLong: ['start-event-0-8s-camera-1m38-LONG.MOV', 100, 8, 2], // the screen goes dark at 109 s
  countdown: ['lockscreen-countdown-4-to-1-then-last-photo.MOV', 0, 6.4, 1.6],
  countdownToLast: ['lockscreen-countdown-4-to-1-then-last-photo.MOV', 0, 12.6, 2.4],
  lastToDeveloping: ['last-photo-to-developing.MOV', 0, 8.4, 2],
  developingToMoments: ['developing-to-moments.MOV', 0, 4.6, 1.2],
  developingShort: ['developing-countdown-short.MOV', 0, 2.19, 1],
  momentsLive: ['moments-live-see-your-film.MOV', 1.5, 4.4, 1.2], // 'My wedding' hero, then its developing state
  momentsToGallery: ['moments-to-lena-tom-gallery.MOV', 3.3, 6.6, 1.6], // from the album opening: the list shows other films
  momentsOpenAlbum: ['moments-open-lena-tom-album.MOV', 3.6, 3, 1], // only the album part; the phone drops away at 6.8 s
  albumHero: ['album-lena-tom-hero.MOV', 0, 3, 1],
  albumViewer: ['album-lena-tom-scroll-then-viewer.MOV', 3.5, 7.3, 1.8],
  albumHeroGrid: ['album-lena-tom-hero-to-grid-2.MOV', 0, 6.5, 1.6],
  lisbonViewer: ['album-lisbon-viewer-1.MOV', 0, 8.8, 1.8],
  lisbonViewer2: ['album-lisbon-viewer-2.MOV', 0, 6.7, 1.5],
  createFlow: ['create-full-flow-to-invite-qr.MOV', 6, 13.9, 3],
  createFilm: ['create-name-then-film-picker.MOV', 1, 5.3, 1.2],
  qr: ['invite-qr-code.MOV', 0, 3.5, 1],
  openApp: ['home-open-app-to-moments-2.MOV', 3.5, 3.2, 1],
};
const END = {
  store1: ['appstore-page-1.MOV', 0, 3.4, 1],
  store2: ['appstore-page-2.MOV', 0, 2.4, 1], // the screen dims after 2.5 s
  storePhoto: ['appstore-page-photo.jpg', 0, 2.5, 1],
  home1: ['home-tap-left-icon-1.MOV', 0.5, 3.5, 1],
  home2: ['home-tap-left-icon-2.MOV', 1, 4, 1],
  endcard: null,
};

/** The shorts of shot list 1: persona, card, app clips, ending. */
const PLAN = {
  '01': { card: 31, app: ['camera', 'countdown'], end: 'store1' },
  '02': { card: 35, app: ['qr', 'cameraLong'], end: 'endcard' },
  '03': { card: 31, app: ['momentsToGallery', 'albumViewer'], end: 'home1' },
  '04': { card: 34, app: ['createFlow', 'qr'], end: 'store2' },
  '05': { card: 33, app: ['countdownToLast', 'lastToDeveloping'], end: 'endcard' },
  '06': { card: 32, app: ['albumHero', 'albumViewer'], end: 'storePhoto' },
  '07': { card: 32, app: ['cameraLong', 'camera'], end: 'store1' },
  '08': { card: 35, app: ['qr', 'camera', 'momentsLive'], end: 'home2' },
  '09': { card: 34, app: ['lastToDeveloping', 'developingShort'], end: 'endcard' },
  '10': { card: 31, app: ['momentsOpenAlbum', 'albumHeroGrid'], end: 'store2' },
  '11': { card: 33, app: ['albumViewer', 'albumHeroGrid'], end: 'storePhoto' },
  '12': { card: 32, app: ['qr', 'camera'], end: 'endcard' },
  '13': { card: 33, app: ['momentsLive', 'developingShort'], end: 'store1' },
  '14': { card: 31, app: ['countdown', 'camera'], end: 'home2' },
  '15': { card: 34, app: ['createFilm', 'albumHeroGrid'], end: 'store2' },
  // shot list 2
  '16': { card: 31, app: ['camera', 'countdown'], end: 'store1' },
  '17': { card: 32, app: ['momentsToGallery', 'albumHeroGrid'], end: 'endcard' },
  '18': { card: 35, app: ['createFlow', 'qr'], end: 'home1' },
  '19': { card: 31, app: ['countdownToLast', 'lastToDeveloping'], end: 'store2' },
  '20': { card: 32, app: ['cameraLong', 'camera'], end: 'storePhoto' },
  '21': { card: 33, app: ['albumHero', 'albumViewer'], end: 'endcard' },
  '22': { card: 34, app: ['qr', 'camera'], end: 'store1' },
  '23': { card: 31, app: ['lastToDeveloping', 'developingShort'], end: 'home2' },
  '24': { card: 35, app: ['createFilm', 'qr'], end: 'endcard' },
  '25': { card: 32, app: ['camera', 'countdown'], end: 'store2' },
  '26': { card: 34, app: ['momentsOpenAlbum', 'albumViewer'], end: 'storePhoto' },
  '27': { card: 33, app: ['momentsToGallery', 'albumViewer'], end: 'store1' },
  '28': { card: 34, app: ['createFlow', 'qr'], end: 'endcard' },
  '29': { card: 33, app: ['countdownToLast', 'developingShort'], end: 'home1' },
  '30': { card: 31, app: ['momentsLive', 'developingShort'], end: 'store2' },
};

const ids = process.argv.slice(2).map((a) => a.padStart(2, '0'));
const run = (args, cwd) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], { cwd });
const NORM = 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,format=yuv420p';
const ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2'];

function wrap(text, max = 26) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** drawtext filters for `text`, block centred at `at` of the height. Writes l*.txt into work. */
function textFilters(work, text, at) {
  if (!text) return [];
  copyFileSync('C:/Windows/Fonts/arialbd.ttf', path.join(work, 'font.ttf'));
  const lines = wrap(text);
  const size = 54;
  const lead = Math.round(size * 1.3);
  const top = Math.round(1920 * at - (lines.length * lead) / 2);
  return lines.map((l, i) => {
    writeFileSync(path.join(work, `l${i}.txt`), l);
    return `drawtext=fontfile=font.ttf:textfile=l${i}.txt:fontsize=${size}:fontcolor=white:borderw=4:bordercolor=black@0.85:x=(w-text_w)/2:y=${top + i * lead}`;
  });
}

/** One normalised segment: a clip with its own sound. */
function withSound(src, dst) {
  run(['-i', src, '-vf', NORM, ...ENC, dst]);
}

/** One normalised, muted app segment: [file, start, length, speed], optional text. */
function muted([file, start, length, speed], dst, work, text) {
  const src = path.join(app, file);
  const seconds = length / speed;
  const still = /\.jpe?g$/i.test(file);
  const input = still ? ['-loop', '1', '-t', String(seconds), '-i', src] : ['-ss', String(start), '-t', String(length), '-i', src];
  const zoom = still ? ",zoompan=z='min(zoom+0.0008,1.06)':d=1:s=1080x1920:fps=30" : '';
  const vf = [`setpts=PTS/${speed}`, NORM + zoom, ...textFilters(work, text, 0.1)].join(',');
  run([...input, '-f', 'lavfi', '-t', String(seconds), '-i', 'anullsrc=r=44100:cl=stereo',
    '-map', '0:v', '-map', '1:a', '-vf', vf, '-t', String(seconds), '-shortest', ...ENC, dst], work);
}

/** A card clip `31.mp4`…`35.mp4`, wherever it sits (`NN card/` folders, or `31/`). */
function cardFile(n) {
  for (const dir of [String(n), ...readdirSync(base).filter((d) => d.endsWith(' card'))]) {
    const file = path.join(base, dir, `${n}.mp4`);
    if (existsSync(file)) return file;
  }
  throw new Error(`card ${n}.mp4 not found in ${base}`);
}

function appLineOf(id) {
  const caption = readFileSync(path.join(base, id, 'caption.txt'), 'utf8').replace(/\r\n/g, '\n');
  return /— Text over the app part\n(.+)/.exec(caption)?.[1]?.trim() ?? '';
}

for (const id of ids.length ? ids : Object.keys(PLAN)) {
  const plan = PLAN[id];
  if (!plan) {
    console.error(`  ${id}: not in PLAN`);
    continue;
  }
  const work = path.join(tmpdir(), `left-short-${id}`);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work);
  const parts = [];
  const next = () => path.join(work, `p${parts.length}.mp4`);

  let p = next();
  withSound(path.join(base, id, `${id}.mp4`), p);
  parts.push(p);
  p = next();
  withSound(cardFile(plan.card), p);
  parts.push(p);
  plan.app.forEach((name, i) => {
    const q = next();
    muted(A[name], q, work, i === 0 ? appLineOf(id) : '');
    parts.push(q);
  });
  p = next();
  if (plan.end === 'endcard') {
    run(['-i', path.join(base, 'endcard.mp4'), '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a',
      '-vf', NORM, '-shortest', ...ENC, p]);
  } else muted(END[plan.end], p, work, '');
  parts.push(p);

  const inputs = parts.flatMap((f) => ['-i', f]);
  const chain = parts.map((_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${parts.length}:v=1:a=1[v][a]`;
  const dest = path.join(base, id, `short-${id}.mp4`); // next to the persona clip and post.txt
  run([...inputs, '-filter_complex', chain, '-map', '[v]', '-map', '[a]', ...ENC, '-movflags', '+faststart', dest]);
  rmSync(work, { recursive: true, force: true });
  console.log(`  ${id}: done → Personas - marketing/bride_on_film/${id}/short-${id}.mp4`);
}
