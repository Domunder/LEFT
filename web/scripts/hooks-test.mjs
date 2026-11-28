/**
 * Phase A test (marketing/plans/tiktok-60.md): 2 stills with image-01 and 1 clip
 * with MiniMax-H3-Lite, to check the look and the real cost before the full run.
 *
 *   node scripts/hooks-test.mjs            all three
 *   node scripts/hooks-test.mjs stills     only the stills
 *   node scripts/hooks-test.mjs clip       only the clip
 *
 * Output: `Personas - marketing/bride_on_film/tests/`. MINIMAX_API_KEY in marketing/.env.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const personas = path.join(root, 'Personas - marketing', 'bride_on_film');
const out = path.join(personas, 'tests');
mkdirSync(out, { recursive: true });
const API = 'https://api.minimax.io';
const key = /^MINIMAX_API_KEY=(.+)$/m.exec(readFileSync(path.join(root, 'marketing', '.env'), 'utf8'))?.[1].trim();
if (!key) throw new Error('MINIMAX_API_KEY is missing in marketing/.env');

const REALISM =
  'candid low-quality iPhone front camera selfie, phone held too close at arm\'s length from slightly below, wide-angle distortion, ' +
  'tilted off-centre framing, part of the forehead cut off, harsh unflattering light, digital noise, slightly soft focus, ' +
  'real unretouched skin: visible pores, uneven skin tone, redness, under-eye shadows, small blemishes, frizzy flyaway hair, ' +
  'amateur snapshot, not a model, not a photoshoot, not cinematic, no beauty filter, no makeup glow';

const CRYING =
  'she is really crying: red puffy swollen eyes, glassy wet eyes, visible tears running down both cheeks, wet streaks on her skin, ' +
  'red nose, blotchy red cheeks, mascara slightly smudged under the eyes, trembling half-smile, overwhelmed with happiness';

const STILLS = [
  {
    id: 'still-face-plane',
    persona: 'mara',
    prompt:
      'selfie of the same woman in an airplane window seat the day after her wedding, messy hair in a loose bun with strands falling out, ' +
      'oversized grey knit sweater, headphones around her neck, one hand pressed against her temple, thin ring visible, ' +
      'grey airplane interior and window behind her, flat overhead cabin light. ' + CRYING + '. ' + REALISM,
  },
  {
    id: 'still-face-car',
    persona: 'juno',
    prompt:
      'selfie of the same woman in the passenger seat of a car the day after her wedding, no makeup, hair tied up messily, ' +
      'white hoodie, seatbelt across her chest, hand covering her mouth, ring visible, car headrest and window behind her, ' +
      'late afternoon light through the car window. ' + CRYING + '. ' + REALISM,
  },
  {
    id: 'still-qr-table',
    persona: null,
    skip: true, // take 2 of the first test is kept; the QR goes in with qrcard()
    prompt:
      'top-down photo of a wedding reception place setting on a white linen tablecloth, a scalloped white plate, a folded white napkin ' +
      'with a single pale blue hydrangea stem laid across it, a small cream place card, a blank white square card on the napkin ' +
      '(empty, nothing printed), a wine glass and a water glass at the edge, a woman\'s hand with a nude manicure touching the plate, ' +
      'soft natural window light, shot on an iPhone, slight grain, realistic, no text',
  },
];

const CLIP = {
  id: 'clip-car-tears',
  persona: 'liv',
  prompt:
    'Selfie video. The same woman in a white wedding dress sits in the back seat of a car after the ceremony, pink sunset light ' +
    'through the window. She holds the phone at arm\'s length, slightly shaky and off-centre. She looks at the camera with wet eyes, ' +
    'one happy tear runs down, she laughs softly and wipes it with her ring hand. Subtle, natural movement, handheld phone camera, ' +
    'real phone quality, not cinematic.',
};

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

async function ref(persona) {
  const jpg = await sharp(path.join(personas, `${persona}.png`)).resize(1024, 1024, { fit: 'inside' }).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

/**
 * Makes a still look like a real phone photo: up to 1080x1920 from the model's
 * 720 px (soft, as a front camera is), a little less saturation, a cool cast,
 * luma noise, a touch of blur, then two rounds of JPEG as if sent through a
 * messenger.
 */
async function phoneify(input, output) {
  const W = 1080, H = 1920;
  const base = await sharp(input).resize(W, H, { fit: 'cover' }).modulate({ saturation: 0.9, brightness: 1.02 })
    .recomb([[0.97, 0.02, 0.01], [0.01, 0.98, 0.01], [0.0, 0.02, 1.0]]).blur(0.6).toBuffer();
  const noise = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = 128 + Math.round((Math.random() + Math.random() + Math.random() - 1.5) * 60);
    noise[i * 4] = noise[i * 4 + 1] = noise[i * 4 + 2] = v;
    noise[i * 4 + 3] = 34;
  }
  const grained = await sharp(base).composite([{ input: noise, raw: { width: W, height: H, channels: 4 }, blend: 'overlay' }])
    .jpeg({ quality: 72 }).toBuffer();
  await sharp(grained).jpeg({ quality: 80, chromaSubsampling: '4:2:0' }).toFile(output);
}

/** A cream card with "Scan this" and the demo's real QR code, laid onto the table scene's blank card. */
async function qrcard() {
  const QRCode = (await import('qrcode')).default;
  const url = 'https://leftmoment.com/j/TRYLEFT';
  const qr = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a1a1a', light: '#0000' } });
  const qrInner = qr.replace(/^.*?<svg[^>]*>/s, '').replace(/<\/svg>\s*$/, '');
  const size = /viewBox="0 0 (\d+) (\d+)"/.exec(qr)[1];
  const cw = 460, ch = 300;
  const card = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}">
    <rect width="${cw}" height="${ch}" rx="4" fill="#f4efe6"/>
    <rect x="10" y="10" width="${cw - 20}" height="${ch - 20}" fill="none" stroke="#2a2a2a" stroke-width="1.2"/>
    <text x="122" y="140" text-anchor="middle" font-family="Segoe Script" font-size="42" fill="#222">Scan this</text>
    <text x="122" y="190" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="22" fill="#444">24 photos each</text>
    <svg x="245" y="45" width="200" height="200" viewBox="0 0 ${size} ${size}">${qrInner}</svg>
  </svg>`);
  const rotated = await sharp(await sharp(card).rotate(-6.5, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()).blur(0.9).modulate({ brightness: 0.93 }).png().toBuffer(); // softer and a little darker, like printed paper in the room's light
  const meta = await sharp(rotated).metadata();
  const shadow = await sharp(rotated).ensureAlpha().linear([0, 0, 0, 0.35], [0, 0, 0, 0]).blur(6).png().toBuffer();
  const table = await sharp(path.join(out, 'still-qr-table-2.jpg')).resize(1080, 1920).toBuffer();
  // The blank card in take 2 sits at about (333..687, 717..967) at 1080 px.
  const left = Math.round(515 - meta.width / 2), top = Math.round(830 - meta.height / 2);
  const composed = path.join(out, 'still-qr-table-composed.png');
  await sharp(table)
    .composite([
      { input: shadow, left: left + 6, top: top + 10 },
      { input: rotated, left, top },
    ])
    .png().toFile(composed);
  await phoneify(composed, path.join(out, 'still-qr-table-final.jpg'));
  console.log('qr card: still-qr-table-final.jpg →', url);
}

/** Frames from the test clip: the video model's faces look more real than image-01's. */
async function frames() {
  const ffmpeg = (await import('ffmpeg-static')).default;
  const { execFileSync } = await import('node:child_process');
  for (const t of ['0.4', '3.8']) {
    const raw = path.join(out, `frame-${t}.png`);
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', t, '-i', path.join(out, `${CLIP.id}.mp4`), '-frames:v', '1', raw]);
    await phoneify(raw, path.join(out, `frame-${t}-final.jpg`));
  }
  console.log('frames: frame-0.4-final.jpg, frame-3.8-final.jpg');
}

async function stills() {
  for (const s of STILLS.filter((s) => !s.skip)) {
    const body = { model: 'image-01', prompt: s.prompt, aspect_ratio: '9:16', response_format: 'base64', n: 2, prompt_optimizer: false };
    if (s.persona) body.subject_reference = [{ type: 'character', image_file: await ref(s.persona) }];
    const json = await api('POST', '/v1/image_generation', body);
    const images = json.data?.image_base64 ?? [];
    for (const [i, b64] of images.entries()) {
      const raw = path.join(out, `${s.id}-v2-${i + 1}.jpg`);
      writeFileSync(raw, Buffer.from(b64, 'base64'));
      await phoneify(raw, path.join(out, `${s.id}-v2-${i + 1}-final.jpg`));
    }
    console.log(`${s.id}: ${images.length} images`, json.metadata ?? '');
  }
}

async function clip() {
  const taskFile = path.join(out, `${CLIP.id}.task.json`);
  let task_id = existsSync(taskFile) ? JSON.parse(readFileSync(taskFile, 'utf8')).task_id : null;
  if (!task_id) {
    ({ task_id } = await api('POST', '/v2/video_generation', {
      model: 'MiniMax-H3-Lite',
      content: [
        { type: 'text', text: CLIP.prompt },
        { type: 'image_url', image_url: { url: await ref(CLIP.persona) }, role: 'reference_image' },
      ],
      resolution: '768P',
      duration: 5,
      ratio: '9:16',
      generate_audio: true,
    }));
    writeFileSync(taskFile, JSON.stringify({ task_id }));
    console.log(`${CLIP.id}: task ${task_id}`);
  }
  for (;;) {
    const { task: t } = await api('GET', `/v2/query/video_generation/${task_id}`);
    if (t.status === 'succeeded') {
      const res = await fetch(t.content.url);
      writeFileSync(path.join(out, `${CLIP.id}.mp4`), Buffer.from(await res.arrayBuffer()));
      console.log(`${CLIP.id}: done`, JSON.stringify(t.usage ?? {}));
      return;
    }
    if (t.status === 'failed' || t.status === 'cancelled') throw new Error(`${CLIP.id}: ${t.status} ${JSON.stringify(t.error)}`);
    await new Promise((r) => setTimeout(r, 10_000));
  }
}

const what = process.argv[2];
if (!what || what === 'stills') await stills();
if (!what || what === 'clip') await clip();
if (what === 'qr') await qrcard();
if (what === 'frames') await frames();
