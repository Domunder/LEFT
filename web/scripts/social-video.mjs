/**
 * Turns rendered social posts into short vertical videos with music, so a
 * scheduler can post them without anyone picking a sound in the app.
 *
 *   npm run social -- afterdark-week1          first: the slides (queue/…/{id}/tiktok/*.jpg)
 *   npm run social-video -- afterdark-week1    then: queue/…/{id}/video.mp4 for every post
 *   SOCIAL_ONLY=ad-3 npm run social-video -- afterdark-week1
 *
 * One slide: 7 s with a slow push-in. Several: 2.8 s each (the closing brand
 * slide 2.4 s), 0.4 s cross-fades, the same push-in. 1080x1920, 30 fps, H.264
 * + AAC, faststart.
 *
 * Music: the post file's "## Sound" section says `music: {mood}`; a track is
 * picked from marketing/music/{mood}/ (stable per post), faded in and out.
 * Only tracks whose licence allows commercial use on social media go there —
 * each is logged in marketing/music/LICENSES.md (marketing/CLAUDE.md rule 5).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const folder = process.argv[2] ?? 'afterdark-week1';
const postsDir = path.join(root, 'marketing', 'posts', folder);
const queueDir = path.join(root, 'marketing', 'queue', folder);
const musicDir = path.join(root, 'marketing', 'music');
const ONLY = process.env.SOCIAL_ONLY;

const W = 1080, H = 1920, FPS = 30;
const SINGLE = 7, SLIDE = 2.8, BRAND = 2.4, FADE = 0.4;

const tracksIn = (dir) => (existsSync(dir)
  ? readdirSync(dir).filter((f) => /\.(mp3|m4a|wav|aac|ogg)$/i.test(f)).sort().map((f) => path.join(dir, f))
  : []);
const hash = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

function trackFor(id, mood) {
  const pool = tracksIn(path.join(musicDir, mood));
  const fallback = existsSync(musicDir)
    ? readdirSync(musicDir, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => tracksIn(path.join(musicDir, d.name)))
    : [];
  const list = pool.length ? pool : fallback;
  if (!list.length) {
    throw new Error(`No music in ${musicDir}. Put licensed tracks in marketing/music/{upbeat,funny,warm}/ (see the posts README).`);
  }
  if (!pool.length) console.log(`  (no tracks in music/${mood}/, using another mood)`);
  return list[hash(id) % list.length];
}

if (!existsSync(queueDir)) throw new Error(`Nothing rendered in ${queueDir}. Run npm run social -- ${folder} first.`);
const ids = readdirSync(postsDir).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3)).sort();

for (const id of ids) {
  if (ONLY && id !== ONLY) continue;
  const slidesDir = path.join(queueDir, id, 'tiktok');
  if (!existsSync(slidesDir)) { console.log(`${id}: not rendered, skipped`); continue; }
  const slides = readdirSync(slidesDir).filter((f) => /^\d+\.jpg$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
  const post = readFileSync(path.join(postsDir, `${id}.md`), 'utf8').replace(/\r\n/g, '\n');
  const mood = /^## Sound\n+music:\s*(\S+)/m.exec(post)?.[1] ?? 'upbeat';
  const isBrand = (index) => {
    // The renderer's closing brand slide is the last one when the post file ends its slides with `brand: true`.
    const slideBlock = /^## Slides\n([\s\S]*?)^## /m.exec(post)?.[1] ?? '';
    const kinds = slideBlock.split(/^- /m).slice(1);
    return /^brand:\s*true/m.test(kinds[index] ?? '');
  };
  const durations = slides.length === 1 ? [SINGLE] : slides.map((_, i) => (isBrand(i) ? BRAND : SLIDE));
  const total = durations.reduce((a, b) => a + b, 0) - FADE * (slides.length - 1);
  const track = trackFor(id, mood);

  const inputs = [];
  const filters = [];
  slides.forEach((file, i) => {
    inputs.push('-loop', '1', '-framerate', String(FPS), '-t', String(durations[i]), '-i', path.join(slidesDir, file));
    const frames = Math.round(durations[i] * FPS);
    // A slow push-in, 1.00 → 1.05 over the slide; the brand slide stays still.
    const zoom = isBrand(i) ? '1' : `1+0.05*on/${frames}`;
    filters.push(`[${i}:v]scale=${W * 2}:${H * 2},zoompan=z='${zoom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS},setsar=1,format=yuv420p[v${i}]`);
  });
  let last = 'v0';
  let offset = durations[0] - FADE;
  for (let i = 1; i < slides.length; i++) {
    filters.push(`[${last}][v${i}]xfade=transition=fade:duration=${FADE}:offset=${offset.toFixed(2)}[x${i}]`);
    last = `x${i}`;
    offset += durations[i] - FADE;
  }
  const audio = slides.length;
  inputs.push('-stream_loop', '-1', '-i', track);
  filters.push(`[${audio}:a]atrim=0:${total.toFixed(2)},asetpts=N/SR/TB,afade=t=in:d=0.6,afade=t=out:st=${(total - 1.5).toFixed(2)}:d=1.5,volume=0.9[a]`);

  const out = path.join(queueDir, id, 'video.mp4');
  execFileSync(ffmpeg, [
    '-y', '-loglevel', 'error', ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', `[${last}]`, '-map', '[a]',
    '-t', total.toFixed(2), '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out,
  ]);
  console.log(`${id}: video.mp4  ${total.toFixed(1)} s · ${slides.length} slide(s) · ${path.relative(musicDir, track)}`);
}
