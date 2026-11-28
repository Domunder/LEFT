/**
 * The pictures for a week of social posts, from OpenAI's image model.
 *
 *   npm run party-pics -- ad-2 ad-4           2 variants per picture of these posts
 *   npm run party-pics -- all                 every post in the folder
 *   npm run party-pics -- ad-1 --n 4          more variants (1–9)
 *   npm run party-pics -- ad-1 --quality high low | medium (default) | high
 *   npm run party-pics -- ad-1 --dry          print the prompts and the cost, no API call
 *   npm run party-pics -- ad-1 --force        make them again although they exist
 *   npm run party-pics -- --pick fte-1 3      use variant 3 of fte-1 for the post
 *   --folder afterdark-week1                  the posts folder (default)
 *
 * A post file's "## Pictures" section lists its pictures as
 *   ### raw/fte-1.flash.jpg
 *   ```prompt
 *   …
 *   ```
 * The folder's README.md holds the style blocks (```style-flash, ```style-soft):
 * the one matching the file's preset goes in front of every prompt.
 *
 * Variants land in marketing/stock/afterdark-ai/raw/candidates/{name}/ with a
 * contact sheet (sheet.jpg) to choose from; --pick copies one to raw/{name}.jpg,
 * where `npm run worn` takes over. Model gpt-image-2, 1024x1536 (portrait),
 * three pictures at a time. OPENAI_API_KEY in ../marketing/.env (gitignored).
 *
 * MiniMax image-01 was tried first (2026-11-23) and drew its own
 * prompt-rewriting notes as garbled text pages in 19 of 22 test images.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const stock = path.join(root, 'marketing', 'stock', 'afterdark-ai');
const candidatesDir = path.join(stock, 'raw', 'candidates');
const API = 'https://api.openai.com/v1/images/generations';
const MODEL = 'gpt-image-2';
const MAX_PROMPT = 30000;
const PARALLEL = 3;

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : fallback;
};
const valued = new Set(['--n', '--folder', '--pick', '--quality']);
const positional = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
const folder = option('folder', 'afterdark-week1');
const postsDir = path.join(root, 'marketing', 'posts', folder);
const n = Number(option('n', 2));
const quality = option('quality', 'medium');
if (!['low', 'medium', 'high'].includes(quality)) throw new Error('--quality must be low, medium or high');
if (!Number.isInteger(n) || n < 1 || n > 9) throw new Error('--n must be 1–9');
const dry = args.includes('--dry');
const force = args.includes('--force');

// ── Pick ───────────────────────────────────────────────────────────────────

if (args.includes('--pick')) {
  const name = option('pick');
  const variant = positional[0];
  if (!name || !variant) throw new Error('Usage: npm run party-pics -- --pick fte-1 3');
  const dir = existsSync(candidatesDir)
    && readdirSync(candidatesDir).find((d) => d === name || d.startsWith(`${name}.`));
  if (!dir) throw new Error(`No candidates for "${name}" in ${candidatesDir}`);
  const from = path.join(candidatesDir, dir, `${variant}.jpg`);
  if (!existsSync(from)) throw new Error(`No variant ${variant} in ${path.join(candidatesDir, dir)}`);
  const base = dir.split('.')[0];
  for (const old of readdirSync(path.join(stock, 'raw'))) {
    if (old.split('.')[0] === base && /\.(jpe?g|png|webp)$/i.test(old)) rmSync(path.join(stock, 'raw', old));
  }
  copyFileSync(from, path.join(stock, 'raw', `${dir}.jpg`));
  console.log(`raw/${dir}.jpg  ← variant ${variant}. Next: npm run worn`);
  process.exit(0);
}

// ── Prompts ────────────────────────────────────────────────────────────────

if (!positional.length) {
  console.error('Which posts? e.g. npm run party-pics -- ad-2 ad-4');
  process.exit(1);
}
const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const readme = read(path.join(postsDir, 'README.md'));
const style = (preset) => {
  const found = new RegExp('```style-' + preset + '\\n([\\s\\S]*?)\\n```').exec(readme);
  if (!found) throw new Error(`No \`\`\`style-${preset} block in ${folder}/README.md`);
  return found[1].trim();
};

const ids = positional.includes('all')
  ? readdirSync(postsDir).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3)).sort()
  : positional;
const jobs = [];
for (const id of ids) {
  const file = path.join(postsDir, `${id}.md`);
  if (!existsSync(file)) throw new Error(`No post ${id} in ${postsDir}`);
  const section = /^## Pictures?\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(read(file))?.[1] ?? '';
  const found = [...section.matchAll(/^### raw\/(\S+)\n[\s\S]*?```prompt\n([\s\S]*?)\n```/gm)];
  if (!found.length) throw new Error(`${id}: no "### raw/…" picture with a \`\`\`prompt block`);
  for (const [, fileName, text] of found) {
    const name = fileName.replace(/\.(jpe?g|png|webp)$/i, '');
    const prompt = `${style(name.split('.').includes('soft') ? 'soft' : 'flash')}\n\n${text.trim()}`;
    if (prompt.length > MAX_PROMPT) throw new Error(`${id} ${name}: prompt is ${prompt.length} characters, the limit is ${MAX_PROMPT}`);
    jobs.push({ id, name, prompt });
  }
}

// ── Generate ───────────────────────────────────────────────────────────────

const todo = jobs.filter((job) => force || !existsSync(path.join(candidatesDir, job.name, 'sheet.jpg')));
for (const job of jobs.filter((j) => !todo.includes(j))) console.log(`${job.name}: already made (--force to redo)`);
console.log(`${todo.length} picture(s) × ${n} variants = ${todo.length * n} images (${MODEL}, ${quality})`);
if (dry) {
  for (const job of todo) console.log(`\n── ${job.id} · ${job.name} (${job.prompt.length} chars)\n${job.prompt}`);
  process.exit(0);
}
if (!todo.length) process.exit(0);

const env = path.join(root, 'marketing', '.env');
const key = existsSync(env) && /^OPENAI_API_KEY=(.+)$/m.exec(read(env))?.[1].trim();
if (!key) throw new Error('OPENAI_API_KEY is missing in marketing/.env');

async function generate(prompt) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, prompt, size: '1024x1536', quality, n, output_format: 'jpeg' }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(`OpenAI ${res.status}: ${json.error?.message ?? JSON.stringify(json)}`);
  return { images: (json.data ?? []).map((d) => d.b64_json).filter(Boolean), tokens: json.usage?.output_tokens ?? 0 };
}

/** All variants side by side, numbered, to choose from on one screen. */
async function contactSheet(dir, count) {
  const w = 360, h = 640, gap = 12, cols = Math.min(count, 5), rows = Math.ceil(count / cols);
  const tiles = [];
  for (let i = 0; i < count; i++) {
    const thumb = await sharp(path.join(dir, `${i + 1}.jpg`)).resize(w, h, { fit: 'cover' }).toBuffer();
    const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <rect x="12" y="12" width="56" height="56" rx="28" fill="#101010" opacity=".85"/>
      <text x="40" y="51" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="30" fill="#f0ede8">${i + 1}</text></svg>`);
    const left = gap + (i % cols) * (w + gap), top = gap + Math.floor(i / cols) * (h + gap);
    tiles.push({ input: thumb, left, top }, { input: label, left, top });
  }
  await sharp({ create: { width: gap + cols * (w + gap), height: gap + rows * (h + gap), channels: 3, background: '#101010' } })
    .composite(tiles).jpeg({ quality: 85 }).toFile(path.join(dir, 'sheet.jpg'));
}

let tokens = 0;
async function run(job) {
  try {
    const result = await generate(job.prompt);
    tokens += result.tokens;
    if (!result.images.length) return console.log(`${job.id} · ${job.name}: nothing came back`);
    const dir = path.join(candidatesDir, job.name);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const [i, b64] of result.images.entries()) {
      await sharp(Buffer.from(b64, 'base64')).jpeg({ quality: 95 }).toFile(path.join(dir, `${i + 1}.jpg`));
    }
    writeFileSync(path.join(dir, 'prompt.txt'), `${job.prompt}\n\n${MODEL} · ${quality} · ${new Date().toISOString()}\n`);
    await contactSheet(dir, result.images.length);
    console.log(`${job.id} · ${job.name}: ${result.images.length} variant(s) → raw/candidates/${job.name}/sheet.jpg`);
  } catch (error) {
    console.log(`${job.id} · ${job.name}: FAILED — ${error.message}`);
  }
}
const queue = [...todo];
await Promise.all(Array.from({ length: PARALLEL }, async () => { while (queue.length) await run(queue.shift()); }));
console.log(`\n${tokens} image output tokens in total (OpenAI bills per token; the usage page shows the cost).`);
console.log('\nPick one each: npm run party-pics -- --pick <name> <number>, then npm run worn');
