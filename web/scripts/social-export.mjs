/**
 * Packs rendered posts into one folder per posting day, in order, for posting
 * by hand: pictures for TikTok and Instagram, the text to paste, the sound to
 * pick. Plus POSTING-LIST.md and a zip per week.
 *
 *   npm run social-export -- 2026-11-24 afterdark-week1 afterdark-week2 afterdark-week3 afterdark-week4
 *
 * The first argument is the date of the first post; every later post is the
 * next day, in folder order and then file order. Reads
 * marketing/queue/{folder}/{id}/ (from `npm run social`), writes
 * marketing/queue/export-{first date}/.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [start, ...folders] = process.argv.slice(2);
if (!/^\d{4}-\d\d-\d\d$/.test(start ?? '') || !folders.length) {
  console.error('Usage: npm run social-export -- 2026-11-24 afterdark-week1 afterdark-week2 …');
  process.exit(1);
}
const out = path.join(root, 'marketing', 'queue', `export-${start}`);
if (existsSync(out)) throw new Error(`${out} exists already — move or delete it first.`);
mkdirSync(out, { recursive: true });

const SOUND = {
  upbeat: 'an upbeat party sound from the trending list',
  funny: 'a funny, bouncy sound from the trending list',
  warm: 'a soft, nostalgic sound from the trending list',
};
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const timeFor = (day) => (day === 0 || day === 6 ? '12:00' : day === 5 ? '19:00' : '18:30');

const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const section = (text, name) => new RegExp(`^${name}\\n([\\s\\S]*?)(?=^#{2,3} |$(?![\\s\\S]))`, 'm').exec(text)?.[1].trim() ?? '';

const list = [];
let n = 0;
for (const folder of folders) {
  const postsDir = path.join(root, 'marketing', 'posts', folder);
  const week = [];
  for (const file of readdirSync(postsDir).filter((f) => f.endsWith('.md') && f !== 'README.md').sort((a, b) => parseInt(a.slice(3)) - parseInt(b.slice(3)))) {
    const id = file.slice(0, -3);
    const rendered = path.join(root, 'marketing', 'queue', folder, id);
    if (!existsSync(rendered)) throw new Error(`${folder}/${id} is not rendered. Run npm run social -- ${folder}`);
    const post = read(path.join(postsDir, file));
    const date = new Date(`${start}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + n);
    const label = `${DAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
    const time = timeFor(date.getUTCDay());
    const name = `${String(n + 1).padStart(2, '0')} ${label} - ${id}`;
    const target = path.join(out, `week ${Math.floor(n / 7) + 1}`, name);
    cpSync(path.join(rendered, 'tiktok'), path.join(target, 'TikTok'), { recursive: true });
    cpSync(path.join(rendered, 'instagram'), path.join(target, 'Instagram'), { recursive: true });

    const hook = /text:\s*(.+)/.exec(post)?.[1].replace(/\*/g, '') ?? id;
    const mood = /^music:\s*(\S+)/m.exec(post)?.[1] ?? 'upbeat';
    const slides = readdirSync(path.join(rendered, 'tiktok')).length;
    const tags = section(post, '## Hashtags');
    const text = `${label}, ${time} — ${id}
${slides > 1 ? `Carousel: ${slides} pictures, post them in order 1 → ${slides}.` : 'One picture.'}

TIKTOK (photo post, pictures from the TikTok folder)
${section(post, '### TikTok')}

${tags}

INSTAGRAM (${slides > 1 ? 'carousel' : 'photo post'}, pictures from the Instagram folder)
${section(post, '### Instagram')}

${tags}

SOUND: ${SOUND[mood] ?? SOUND.upbeat}. Pick it in the app when posting.
AI LABEL: on (TikTok: More options → AI-generated content · Instagram: Advanced settings → AI info).
`;
    writeFileSync(path.join(target, 'post.txt'), text);
    week.push(`| ${String(n + 1).padStart(2, '0')} | ${label} | ${time} | ${hook} | ${slides} | ${mood} |`);
    n++;
  }
  list.push(week);
}

const md = `# Posting list — left.afterdark, from ${start}

One post a day, the same on TikTok and Instagram. Each day's folder has the
pictures (TikTok 1080×1920, Instagram 1080×1350) and \`post.txt\` with
everything to paste. Every post: **AI label on**, sound picked in the app.

${list.map((week, i) => `## Week ${i + 1}

| # | Day | Time | Hook | Pictures | Sound |
|---|---|---|---|---|---|
${week.join('\n')}`).join('\n\n')}

## Each day, about 5 minutes

1. TikTok: + → Upload → Photo → the pictures from \`TikTok/\` in order → add
   the sound → caption + hashtags from \`post.txt\` → More options → AI-generated
   content on → Post (or schedule it in TikTok Studio on the desktop).
2. Instagram: + → Post → the pictures from \`Instagram/\` in order → add
   music → caption + hashtags → Advanced settings → AI info on → Share.
3. Answer comments in the first hour.
4. 48 h later: screenshot the insights into \`marketing/results/\`.
`;
writeFileSync(path.join(out, 'POSTING-LIST.md'), md);

for (const week of readdirSync(out).filter((d) => d.startsWith('week '))) {
  // Windows' own bsdtar writes zips (-a); Git Bash's GNU tar, first on PATH there, does not.
  const tar = process.platform === 'win32' ? 'C:\\Windows\\System32\\tar.exe' : 'tar';
  execFileSync(tar, ['-a', '-cf', `${week.replace(' ', '-')}.zip`, week], { cwd: out });
}
console.log(`${n} posts → ${out}`);
