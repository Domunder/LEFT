/**
 * Makes clean images (AI or stock) look like snapshots somebody took at a
 * party ten years ago: soft, noisy, flash-blown faces, a dark room behind,
 * a little tilt, crushed JPEG, now and then motion blur or a date stamp.
 *
 *   npm run worn                                   # marketing/stock/afterdark-ai/raw → marketing/stock/afterdark-ai
 *   npm run worn -- <in-dir> <out-dir>
 *   npm run worn -- --preset flash --stamp         # one preset for all, with the orange date stamp
 *
 * Presets: soft (old phone, no flash), flash (point-and-shoot flash at night),
 * blur (flash + someone moved), mix (default: picked per file, stable per name).
 * A file name can force one: "fte-1.flash.png", "chars-2.blur.stamp.jpg".
 *
 * The LEFT look is NOT applied here — social-posts.mjs grades the result with
 * the post's look, as it does every photo. Output is JPEG at 1440 px long edge.
 */
import { existsSync, readdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(web, '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
};
const positional = args.filter((arg, i) => !arg.startsWith('--') && !args[i - 1]?.startsWith('--preset'));
const inDir = path.resolve(positional[0] ?? path.join(root, 'marketing', 'stock', 'afterdark-ai', 'raw'));
const outDir = path.resolve(positional[1] ?? path.join(root, 'marketing', 'stock', 'afterdark-ai'));
const PRESETS = ['soft', 'flash', 'blur'];
const forced = option('preset');
if (forced && forced !== 'mix' && !PRESETS.includes(forced)) throw new Error(`Unknown preset "${forced}" (${PRESETS.join(', ')}, mix)`);

/** A small seeded random, so the same file always comes out the same. */
function rng(seedText) {
  let h = 2166136261;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const LONG_EDGE = 1440;

async function wear(file, outFile) {
  const base = path.basename(file);
  const tags = base.toLowerCase().split('.');
  const random = rng(base);
  const preset = PRESETS.find((p) => tags.includes(p))
    ?? (forced && forced !== 'mix' ? forced : PRESETS[Math.floor(random() * 2.6) % 3]); // flash most often
  const stamp = tags.includes('stamp') || flag('stamp');

  // 1. Tilt a little and crop the corners away — nobody holds a camera level at 1am.
  const tilt = (random() - 0.5) * (preset === 'soft' ? 2 : 4);
  const meta = await sharp(file).rotate().metadata();
  const rotated = await sharp(file).rotate().rotate(tilt, { background: '#000' }).toBuffer({ resolveWithObject: true });
  const pad = Math.abs(Math.sin((tilt * Math.PI) / 180));
  const cropW = Math.round(meta.width * (1 - pad * 1.2));
  const cropH = Math.round(meta.height * (1 - pad * 1.2));
  const cropped = sharp(rotated.data).extract({
    left: Math.round((rotated.info.width - cropW) / 2),
    top: Math.round((rotated.info.height - cropH) / 2),
    width: cropW,
    height: cropH,
  });

  // 2. Lose detail: shrink to an old phone's resolution and back up.
  const small = preset === 'soft' ? 720 : 860;
  const scale = LONG_EDGE / Math.max(cropW, cropH);
  const width = Math.round(cropW * scale);
  const height = Math.round(cropH * scale);
  let pipeline = sharp(await cropped.resize({ width: Math.round(small * (cropW / Math.max(cropW, cropH))) }).toBuffer())
    .resize(width, height, { kernel: 'cubic' })
    .blur(preset === 'soft' ? 1.1 : 0.7);
  if (preset === 'blur') {
    // Someone moved: a sideways smear, 9–17 px.
    const size = 9 + 2 * Math.floor(random() * 5);
    const kernel = new Array(size * 3).fill(0).map((_, k) => (k >= size && k < size * 2 ? 1 / size : 0));
    pipeline = pipeline.convolve({ width: size, height: 3, kernel });
  }
  const { data } = await pipeline.removeAlpha().raw().toBuffer({ resolveWithObject: true });

  // 3. Light: flash blows out the middle and leaves the room dark; the soft
  //    preset is a dim room shot without flash, warm and murky.
  const cx = width * (0.4 + random() * 0.2);
  const cy = height * (0.38 + random() * 0.15);
  const reach = Math.hypot(width, height) * 0.48;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const d = Math.min(1, Math.hypot(x - cx, y - cy) / reach);
      let r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
      if (preset === 'soft') {
        const lift = 0.06, fall = 1 - 0.35 * d * d;
        r = (r * 0.92 + lift) * fall * 1.04; g = (g * 0.9 + lift) * fall; b = (b * 0.84 + lift) * fall * 0.92;
      } else {
        const gain = 1.35 - 1.05 * d ** 1.6; // hot centre, falling to near black
        r = r * gain; g = g * gain; b = b * gain * 0.97;
        // Clip like a small sensor: highlights go flat white.
        r = Math.min(1, r * 1.08); g = Math.min(1, g * 1.08); b = Math.min(1, b * 1.06);
      }
      // Noise, heavier in the shadows, a touch of colour in it.
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const amount = (preset === 'soft' ? 0.07 : 0.05) * (1.4 - luma);
      const n = (random() - 0.5) * amount;
      data[i] = Math.max(0, Math.min(255, (r + n + (random() - 0.5) * amount * 0.4) * 255));
      data[i + 1] = Math.max(0, Math.min(255, (g + n) * 255));
      data[i + 2] = Math.max(0, Math.min(255, (b + n + (random() - 0.5) * amount * 0.5) * 255));
    }
  }

  // 4. The orange date stamp of a cheap camera, bottom right.
  const layers = [];
  if (stamp) {
    const year = 12 + Math.floor(random() * 5);
    const month = 1 + Math.floor(random() * 12);
    const day = 1 + Math.floor(random() * 28);
    const text = `'${year} ${String(month).padStart(2, '0')} ${String(day).padStart(2, '0')}`;
    const fontSize = Math.round(width * 0.045);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs><filter id="g"><feGaussianBlur stdDeviation="${fontSize * 0.06}"/></filter></defs>
      <text x="${width * 0.93}" y="${height * 0.93}" text-anchor="end" font-family="Consolas, 'Courier New', monospace"
        font-weight="bold" font-size="${fontSize}" fill="#ff8a1c" opacity="0.85" filter="url(#g)">${text}</text></svg>`;
    layers.push({ input: Buffer.from(svg) });
  }

  // 5. Crush it twice, like an upload to an old social network and back.
  const once = await sharp(data, { raw: { width, height, channels: 3 } }).composite(layers).jpeg({ quality: 58 }).toBuffer();
  await sharp(once).jpeg({ quality: 72, chromaSubsampling: '4:2:0' }).toFile(outFile);
  return { preset, stamp };
}

if (!existsSync(inDir)) throw new Error(`No input folder ${inDir}. Put the clean images there first.`);
await mkdir(outDir, { recursive: true });
const files = readdirSync(inDir).filter((name) => /\.(jpe?g|png|webp)$/i.test(name)).sort();
if (!files.length) console.log(`Nothing in ${inDir}`);
for (const name of files) {
  const clean = name.replace(/\.(soft|flash|blur|stamp)(?=\.)/gi, '').replace(/\.(png|webp|jpeg)$/i, '.jpg');
  const { preset, stamp } = await wear(path.join(inDir, name), path.join(outDir, clean));
  console.log(`${clean}  ${preset}${stamp ? ' + stamp' : ''}`);
}
