/**
 * The invitation card maker at /card/: a form on one side, the card on the
 * other. Everything happens in the browser — a photo or a QR picture the
 * visitor adds is never sent anywhere. The one request is the check of a LEFT
 * invite link (`invite_preview`), so that nobody prints a code that is dead.
 */
import QRCode from 'qrcode';
import { SITE } from '../site';
import { pdfFromJpeg } from './pdf';
import { FACES, SIZES, THEMES, drawCard, type Card, type FontId, type Layout, type Qr, type SizeId, type ThemeId } from './render';

type QrMode = 'left' | 'link' | 'image';
type Occasion = 'wedding' | 'birthday' | 'party' | 'trip';

/** What the form holds and the browser remembers (no pictures). */
type Saved = {
  mode: QrMode;
  leftLink: string;
  ownLink: string;
  occasion: Occasion;
  eyebrow: string;
  title: string;
  date: string;
  line: string;
  layout: Layout;
  theme: ThemeId;
  font: FontId;
  border: boolean;
  size: SizeId;
  photoY: number;
};

const PRESETS: Record<Occasion, { eyebrow: string; title: string; date: string; left: string; own: string }> = {
  wedding: {
    eyebrow: 'Our wedding, through your eyes',
    title: 'Lena & Tom',
    date: 'Saturday, 14 June · Villa Rosa',
    left: 'Scan to take photos. We’ll all see them when the night is over.',
    own: 'Scan to share your photos with us.',
  },
  birthday: {
    eyebrow: 'Tonight, you’re the photographer',
    title: 'Anna turns 30',
    date: 'Friday, 12 September · 8 pm',
    left: 'Scan to take photos. They develop when the party ends.',
    own: 'Scan to share your photos of the night.',
  },
  party: {
    eyebrow: 'One night, one film',
    title: 'Summer party',
    date: 'Saturday, 2 August · from 7 pm',
    left: 'Scan to take photos. Nobody sees them until the end.',
    own: 'Scan to add your photos.',
  },
  trip: {
    eyebrow: 'One trip, one film',
    title: 'Lisbon weekend',
    date: '3 – 6 October',
    left: 'Scan to join. The photos develop on the way home.',
    own: 'Scan to add your photos of the trip.',
  },
};

const DEFAULTS: Saved = {
  mode: 'left',
  leftLink: '',
  ownLink: '',
  occasion: 'wedding',
  eyebrow: PRESETS.wedding.eyebrow,
  title: PRESETS.wedding.title,
  date: PRESETS.wedding.date,
  line: PRESETS.wedding.left,
  layout: 'classic',
  theme: 'cream',
  font: 'newsreader',
  border: true,
  size: 'card',
  photoY: 0.35,
};

const STORE = 'left:card';
/** The app's invite codes (mobile/src/lib/invite.ts): no I, O, 0 or 1. */
const CODE = /^[A-HJ-NP-Z2-9]{6,12}$/;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = $('card-maker');
const canvas = $<HTMLCanvasElement>('card-canvas');

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Saved>;
    const saved = { ...DEFAULTS, ...raw };
    if (!(saved.theme in THEMES)) saved.theme = DEFAULTS.theme;
    if (!(saved.size in SIZES)) saved.size = DEFAULTS.size;
    if (!(saved.occasion in PRESETS)) saved.occasion = DEFAULTS.occasion;
    return saved;
  } catch {
    return { ...DEFAULTS };
  }
}

const state = load();
let photo: Card['photo'] = null;
let samplePhoto: Card['photo'] = null;
let ownQr: Extract<Qr, { kind: 'image' }> | null = null;
let logo: HTMLImageElement | null = null;

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    // Private mode: the form simply starts over next time.
  }
}

function image(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

function modules(text: string, sample = false): Qr {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules;
  return { kind: 'modules', count: qr.size, matrix: qr.data, sample };
}

/** The code in an invite link, or a code typed alone. The demo's code is not an invite. */
function inviteCode(text: string): string | null {
  const trimmed = text.trim();
  const match = trimmed.match(/\/j\/([A-Za-z0-9]+)/);
  const code = (match ? match[1]! : trimmed).toUpperCase();
  return CODE.test(code) && code !== SITE.demoCode ? code : null;
}

/** A link as typed ("example.com/album") with its scheme. */
function ownUrl(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < 4 || /\s/.test(trimmed)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    return new URL(withScheme).hostname.includes('.') ? withScheme : null;
  } catch {
    return null;
  }
}

/** The code on the card, and whether it may be printed (a sample may not). */
function currentQr(): { qr: Qr; real: boolean } {
  if (state.mode === 'left') {
    const code = inviteCode(state.leftLink);
    if (code) return { qr: modules(`${SITE.url}/j/${code}`), real: true };
  } else if (state.mode === 'link') {
    const url = ownUrl(state.ownLink);
    if (url) return { qr: modules(url), real: true };
  } else if (ownQr) {
    return { qr: ownQr, real: true };
  }
  return { qr: modules(`${SITE.url}${SITE.demoPath}`, true), real: false };
}

function card(): { card: Card; real: boolean } {
  const { qr, real } = currentQr();
  return {
    real,
    card: {
      layout: state.layout,
      theme: state.theme,
      font: state.font,
      border: state.border,
      eyebrow: state.eyebrow,
      title: state.title,
      date: state.date,
      line: state.line,
      foot: state.mode === 'left' ? 'made with LEFT' : 'made with leftmoment.com',
      qr,
      photo: photo ?? samplePhoto,
      photoY: state.photoY,
      logo,
    },
  };
}

let queued = false;
function draw() {
  // The buttons and notes follow at once; only the drawing waits for a frame.
  reflect(currentQr().real);
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const [pw, ph] = SIZES[state.size].px;
    const box = canvas.parentElement!;
    box.style.aspectRatio = `${pw} / ${ph}`;
    const width = box.clientWidth;
    if (!width) return;
    const ratio = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.round(width * ratio);
    const h = Math.round((w * ph) / pw);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    drawCard(canvas.getContext('2d')!, w, h, card().card);
  });
}

/** Everything on the page that follows the state: panels, notes, the buttons. */
function reflect(real: boolean) {
  root.dataset.mode = state.mode;
  root.dataset.layout = state.layout;
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-download]')) button.disabled = !real;
  $('dl-note').textContent = real
    ? 'Scan the preview with your phone once before you print.'
    : state.mode === 'left'
      ? 'Paste your invite link to download. The code shown is a sample — scan it to try LEFT.'
      : 'Add your link or your QR code to download.';
  $('photo-note').textContent = photo ? 'Your photo. It stays on this device.' : 'A sample photo. Add your own.';
}

function status(text: string, tone: 'ok' | 'warn' | 'quiet' = 'quiet') {
  const el = $('qr-status');
  el.textContent = text;
  el.dataset.tone = tone;
}

let checkTimer = 0;
let checkRun = 0;
/** Asks the server whether the pasted invite exists, so a typo is caught before the printer. */
function checkInvite() {
  clearTimeout(checkTimer);
  const run = ++checkRun;
  if (state.mode !== 'left') return status('');
  if (!state.leftLink.trim()) return status('In LEFT: open your event, tap the QR button, then “Share link”.');
  const code = inviteCode(state.leftLink);
  if (!code) return status('That is not a LEFT invite link. It looks like leftmoment.com/j/ABCD2345.', 'warn');
  status('Checking the link…');
  checkTimer = window.setTimeout(async () => {
    try {
      const api = await import('../shoot/api');
      if (!api.isConfigured()) throw new Error('offline');
      await api.ensureGuest();
      const preview = await api.invitePreview(code);
      if (run !== checkRun) return;
      if (!preview) {
        return status('We could not find this event. Check the link — a wrong code prints a dead QR.', 'warn');
      }
      // A card for an event that is over is a keepsake at best: say so.
      const ended = preview.status === 'developed' || new Date(preview.ends_at).getTime() < Date.now();
      if (ended) return status(`“${preview.name}” has already ended. Guests who scan will see the album.`, 'warn');
      status(`Found: “${preview.name}”. This is the code on your card.`, 'ok');
      if (state.title === PRESETS[state.occasion].title) {
        state.title = preview.name;
        $<HTMLInputElement>('f-title').value = preview.name;
        save();
        draw();
      }
    } catch {
      if (run === checkRun) status('Could not check the link right now. Scan the preview once before you print.');
    }
  }, 500);
}

/** A picture the visitor chose, decoded at a size a card can use. */
async function pick(file: File | undefined, longEdge: number): Promise<{ image: CanvasImageSource; width: number; height: number } | null> {
  if (!file || !file.type.startsWith('image/')) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = await image(url);
    const k = Math.min(1, longEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const copy = document.createElement('canvas');
    copy.width = Math.round(img.naturalWidth * k);
    copy.height = Math.round(img.naturalHeight * k);
    copy.getContext('2d')!.drawImage(img, 0, 0, copy.width, copy.height);
    return { image: copy, width: copy.width, height: copy.height };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function render(size: SizeId): HTMLCanvasElement {
  const [w, h] = SIZES[size].px;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  drawCard(out.getContext('2d')!, w, h, card().card);
  return out;
}

function blob(source: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => source.toBlob((result) => (result ? resolve(result) : reject(new Error('blob'))), type, quality));
}

function hand(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function download(kind: 'pdf' | 'png') {
  if (!card().real) return;
  const out = render(state.size);
  const name = `invitation-card-${state.size === 'card' ? '5x7' : state.size}`;
  if (kind === 'png') return hand(await blob(out, 'image/png'), `${name}.png`);
  const jpeg = new Uint8Array(await (await blob(out, 'image/jpeg', 0.95)).arrayBuffer());
  hand(pdfFromJpeg(jpeg, SIZES[state.size].px, SIZES[state.size].pt), `${name}.pdf`);
}

/** The line under the code follows the kind of code while it is still one of ours. */
function swapLine(to: QrMode) {
  const preset = PRESETS[state.occasion];
  const ours = Object.values(PRESETS).flatMap((entry) => [entry.left, entry.own]);
  if (!ours.includes(state.line)) return;
  state.line = to === 'left' ? preset.left : preset.own;
  $<HTMLTextAreaElement>('f-line').value = state.line;
}

function radios<K extends keyof Saved>(name: string, key: K, after?: (value: Saved[K]) => void) {
  for (const input of root.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) {
    input.checked = input.value === state[key];
    input.addEventListener('change', () => {
      if (!input.checked) return;
      const value = input.value as Saved[K];
      after?.(value);
      state[key] = value;
      save();
      draw();
    });
  }
}

function text<K extends 'eyebrow' | 'title' | 'date' | 'line' | 'leftLink' | 'ownLink'>(id: string, key: K, after?: () => void) {
  const input = $<HTMLInputElement | HTMLTextAreaElement>(id);
  input.value = state[key];
  input.addEventListener('input', () => {
    state[key] = input.value;
    save();
    draw();
    after?.();
  });
}

function start() {
  // A link from the app carries the event's code: /card/?code=ABCD2345.
  const fromApp = inviteCode(new URLSearchParams(location.search).get('code') ?? '');
  if (fromApp) {
    state.mode = 'left';
    state.leftLink = `${SITE.url}/j/${fromApp}`;
    if (Object.values(PRESETS).some((entry) => entry.own === state.line)) state.line = PRESETS[state.occasion].left;
  }

  radios('qr', 'mode', (mode) => {
    swapLine(mode);
    state.mode = mode;
    checkInvite();
  });
  radios('layout', 'layout');
  radios('theme', 'theme');
  radios('font', 'font');
  radios('size', 'size');
  text('left-link', 'leftLink', checkInvite);
  text('own-link', 'ownLink');
  text('f-eyebrow', 'eyebrow');
  text('f-title', 'title');
  text('f-date', 'date');
  text('f-line', 'line');

  const border = $<HTMLInputElement>('f-border');
  border.checked = state.border;
  border.addEventListener('change', () => {
    state.border = border.checked;
    save();
    draw();
  });

  const photoY = $<HTMLInputElement>('f-photo-y');
  photoY.value = String(Math.round(state.photoY * 100));
  photoY.addEventListener('input', () => {
    state.photoY = Number(photoY.value) / 100;
    save();
    draw();
  });

  $<HTMLInputElement>('f-photo').addEventListener('change', async (event) => {
    const picked = await pick((event.target as HTMLInputElement).files?.[0], 2600);
    if (!picked) return;
    photo = picked;
    if (state.layout !== 'photo') {
      state.layout = 'photo';
      for (const input of root.querySelectorAll<HTMLInputElement>('input[name="layout"]')) input.checked = input.value === 'photo';
      save();
    }
    draw();
  });

  $<HTMLInputElement>('own-image').addEventListener('change', async (event) => {
    const picked = await pick((event.target as HTMLInputElement).files?.[0], 1600);
    if (!picked) return;
    ownQr = { kind: 'image', ...picked };
    $('own-image-name').textContent = 'Your QR code is on the card.';
    draw();
  });

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
    const mark = () => button.setAttribute('aria-pressed', String(button.dataset.preset === state.occasion));
    mark();
    button.addEventListener('click', () => {
      const occasion = button.dataset.preset as Occasion;
      const preset = PRESETS[occasion];
      state.occasion = occasion;
      state.eyebrow = preset.eyebrow;
      state.title = preset.title;
      state.date = preset.date;
      state.line = state.mode === 'left' ? preset.left : preset.own;
      $<HTMLInputElement>('f-eyebrow').value = state.eyebrow;
      $<HTMLInputElement>('f-title').value = state.title;
      $<HTMLInputElement>('f-date').value = state.date;
      $<HTMLTextAreaElement>('f-line').value = state.line;
      for (const other of root.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
        other.setAttribute('aria-pressed', String(other === button));
      }
      save();
      draw();
    });
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-download]')) {
    button.addEventListener('click', () => void download(button.dataset.download as 'pdf' | 'png'));
  }

  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas.parentElement!);
  else addEventListener('resize', draw);

  draw();
  checkInvite();

  // The faces and the two pictures arrive after the first drawing; each redraws it.
  void Promise.all(FACES.map((face) => document.fonts.load(face))).then(draw, draw);
  void image(root.dataset.logo!).then((img) => {
    logo = img;
    draw();
  }, () => undefined);
  void image(root.dataset.photo!).then((img) => {
    samplePhoto = { image: img, width: img.naturalWidth, height: img.naturalHeight };
    draw();
  }, () => undefined);
}

start();
