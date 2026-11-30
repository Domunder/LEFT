/**
 * Photographs each article's cover (src/components/BlogHero.astro: the photo
 * as a print beside the LEFT phone) into src/assets/blog-heroes/{slug}.jpg —
 * the picture on the blog's front page, the social card and the structured
 * data. The article's own page draws the cover live and needs no file.
 *
 *   npm run blog:heroes            only articles without a picture
 *   npm run blog:heroes -- --all   every article again
 *   npm run blog:heroes -- a-slug  that article again
 *
 * Best effort on purpose: without a Chrome (CHROME_PATH overrides where it is
 * looked for) it says so and exits 0, so the scheduled blog run still
 * publishes — that article shows its plain photo on the front page until this
 * script runs somewhere with a browser.
 */
import { existsSync, readdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(web, 'src/assets/blog-heroes');
const SIZE = { width: 1600, height: 900 };

const args = process.argv.slice(2);
const all = args.includes('--all');
const named = args.filter((arg) => !arg.startsWith('--'));

const slugs = readdirSync(path.join(web, 'src/content/blog'))
  .filter((name) => name.endsWith('.md'))
  .map((name) => name.slice(0, -3));
const unknown = named.filter((slug) => !slugs.includes(slug));
if (unknown.length) {
  console.error(`blog-heroes: no article "${unknown.join('", "')}"`);
  process.exit(1);
}
const todo = slugs.filter((slug) =>
  named.length ? named.includes(slug) : all || !existsSync(path.join(out, `${slug}.jpg`)),
);
if (!todo.length) {
  console.log('blog-heroes: every article has its picture');
  process.exit(0);
}

/** Playwright's and Puppeteer's downloaded browsers, where a cloud machine may have one. */
function cached() {
  const found = [];
  for (const [dir, tail] of [
    [path.join(homedir(), '.cache/ms-playwright'), ['chrome-linux/chrome', 'chrome-linux64/chrome']],
    [path.join(homedir(), '.cache/puppeteer/chrome'), ['chrome-linux64/chrome']],
  ]) {
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) for (const end of tail) found.push(path.join(dir, name, end));
  }
  return found;
}

const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  ...cached(),
].find((candidate) => candidate && existsSync(candidate));
if (!chrome) {
  console.log(`blog-heroes: no Chrome found, ${todo.length} picture(s) not made (${todo.join(', ')}). Set CHROME_PATH.`);
  process.exit(0);
}

process.env.BLOG_HEROES = '1';
let server;
let browser;
try {
  const [{ dev }, { default: puppeteer }, { default: sharp }] = await Promise.all([
    import('astro'),
    import('puppeteer-core'),
    import('sharp'),
  ]);
  server = await dev({ root: web, logLevel: 'error', devToolbar: { enabled: false }, server: { port: 4392 } });
  browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
  await mkdir(out, { recursive: true });

  for (const slug of todo) {
    const page = await browser.newPage();
    await page.setViewport({ ...SIZE, deviceScaleFactor: 1 });
    await page.goto(`http://localhost:${server.address.port}/blog-hero/${slug}/`, { waitUntil: 'networkidle0' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
    });
    const png = await page.screenshot({ type: 'png' });
    await page.close();
    await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(out, `${slug}.jpg`));
    console.log(`blog-heroes: ${slug}.jpg`);
  }
} catch (error) {
  // Never the reason an article is not published.
  console.log(`blog-heroes: could not make the pictures (${error?.message ?? error})`);
} finally {
  await browser?.close().catch(() => {});
  await server?.stop().catch(() => {});
}
process.exit(0);
