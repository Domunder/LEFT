/**
 * The invitation card maker at /card/, laid out like a design tool: a rail of
 * tools, the open tool's panel, and the card on a workspace. A click on a part
 * of the card opens the tool that changes it.
 *
 * Everything happens in the browser — a photo or a QR picture the visitor adds
 * is never sent anywhere. The one request is the check of a LEFT invite link
 * (`invite_preview`), so that nobody prints a code that is dead.
 */
import QRCode from 'qrcode';
import { SITE } from '../site';
import { pdfFromJpeg } from './pdf';
import {
  FACES,
  LAYOUTS,
  SIZES,
  TEMPLATES,
  THEMES,
  drawCard,
  type Card,
  type FontId,
  type Layout,
  type Part,
  type Qr,
  type Region,
  type SizeId,
  type ThemeId,
} from './render';

type QrMode = 'left' | 'link' | 'image';
type Occasion = 'wedding' | 'birthday' | 'party' | 'trip';
type Tab = 'templates' | 'text' | 'code' | 'photo' | 'style';

/** What the tool holds and the browser remembers (no pictures). */
type Saved = {
  tab: Tab;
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
  tab: 'templates',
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
const TABS: Tab[] = ['templates', 'text', 'code', 'photo', 'style'];
/** Which tool a click on a part of the card opens, the field it lands in, and the tag shown on hover. */
const PARTS: Record<Part, { tab: Tab; field?: string; tag: string }> = {
  eyebrow: { tab: 'text', field: 'f-eyebrow', tag: 'Edit text' },
  title: { tab: 'text', field: 'f-title', tag: 'Edit text' },
  date: { tab: 'text', field: 'f-date', tag: 'Edit text' },
  line: { tab: 'text', field: 'f-line', tag: 'Edit text' },
  qr: { tab: 'code', tag: 'Change code' },
  photo: { tab: 'photo', tag: 'Change photo' },
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const all = <T extends HTMLElement = HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
const root = $('card-maker');
const work = $('work');
const paper = $('paper');
const canvas = $<HTMLCanvasElement>('card-canvas');
const hit = $('hit');

function load(): Saved {
  try {
    const saved = { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Saved>) };
    if (!(saved.theme in THEMES)) saved.theme = DEFAULTS.theme;
    if (!(saved.size in SIZES)) saved.size = DEFAULTS.size;
    if (!(saved.layout in LAYOUTS)) saved.layout = DEFAULTS.layout;
    if (!(saved.occasion in PRESETS)) saved.occasion = DEFAULTS.occasion;
    if (!TABS.includes(saved.tab)) saved.tab = DEFAULTS.tab;
    return saved;
  } catch {
    return { ...DEFAULTS };
  }
}

const state = load();
let photo: Card['photo'] = null;
let samplePhoto: Card['photo'] = null;
let ownQr: Extract<Qr, { kind: 'image' }> | null = null;
/** Where the card's parts are, in CSS pixels of the preview. */
let regions: Region[] = [];
let pixelRatio = 1;

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    // Private mode: the tool simply starts over next time.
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

function card(): Card {
  return {
    layout: state.layout,
    theme: state.theme,
    font: state.font,
    border: state.border,
    eyebrow: state.eyebrow,
    title: state.title,
    date: state.date,
    line: state.line,
    qr: currentQr().qr,
    photo: photo ?? samplePhoto,
    photoY: state.photoY,
  };
}

/** The card as large as the workspace allows, at the print size's proportions. */
function fit() {
  const [pw, ph] = SIZES[state.size].px;
  const style = getComputedStyle(work);
  const availW = work.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const availH = work.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - $('work-foot').offsetHeight;
  if (availW <= 0 || availH <= 0) return null;
  const k = Math.min(availW / pw, availH / ph, 520 / pw);
  const w = Math.floor(pw * k);
  const h = Math.floor(ph * k);
  paper.style.width = `${w}px`;
  paper.style.height = `${h}px`;
  return { w, h };
}

let queued = false;
function draw() {
  // The buttons and notes follow at once; only the drawing waits for a frame.
  reflect();
  refreshThumbs();
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const box = fit();
    if (!box) return;
    pixelRatio = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.round(box.w * pixelRatio);
    const h = Math.round(box.h * pixelRatio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    regions = drawCard(canvas.getContext('2d')!, w, h, card());
    hit.hidden = true;
  });
}

let thumbTimer = 0;
/** The templates show the visitor's own words and code; they follow a little behind the card. */
function refreshThumbs() {
  clearTimeout(thumbTimer);
  thumbTimer = window.setTimeout(() => {
    const base = card();
    for (const button of all<HTMLButtonElement>('[data-template]')) {
      const template = TEMPLATES.find((entry) => entry.id === button.dataset.template);
      const thumb = button.querySelector('canvas');
      if (!template || !thumb) continue;
      drawCard(thumb.getContext('2d')!, thumb.width, thumb.height, {
        ...base,
        layout: template.layout,
        theme: template.theme,
        font: template.font,
        border: template.border,
      });
    }
  }, 180);
}

/** Everything on the page that follows the state: the open tool, panels, notes, the marks on choices. */
function reflect() {
  const { real } = currentQr();
  const layout = LAYOUTS[state.layout];
  root.dataset.tab = state.tab;
  root.dataset.mode = state.mode;
  root.dataset.layout = state.layout;
  root.dataset.real = String(real);
  root.dataset.photo = String(layout.photo);
  root.dataset.paper = String(layout.paper);
  root.dataset.border = String(layout.border);

  for (const button of all<HTMLButtonElement>('[data-tab-button]')) {
    const on = button.dataset.tabButton === state.tab;
    button.setAttribute('aria-selected', String(on));
    button.tabIndex = on ? 0 : -1;
  }
  for (const button of all<HTMLButtonElement>('[data-template]')) {
    const template = TEMPLATES.find((entry) => entry.id === button.dataset.template)!;
    const on =
      template.layout === state.layout &&
      template.font === state.font &&
      (!LAYOUTS[template.layout].paper || template.theme === state.theme) &&
      (!LAYOUTS[template.layout].border || template.border === state.border);
    button.setAttribute('aria-pressed', String(on));
  }
  for (const input of all<HTMLInputElement>('input[type="radio"]')) {
    const key = input.name as 'mode' | 'theme' | 'font' | 'size';
    if (key in state) input.checked = input.value === state[key];
  }
  $<HTMLInputElement>('f-border').checked = state.border;

  $('dl-note').textContent = real
    ? 'Scan the preview with your phone once before you print.'
    : state.mode === 'left'
      ? 'The code shown is a sample. Paste your invite link to download.'
      : 'Add your link or your QR code to download.';
  $('photo-note').textContent = photo ? 'Your photo. It stays on this device.' : 'A sample photo. Add your own.';
}

function open(tab: Tab, focus?: string) {
  state.tab = tab;
  save();
  reflect();
  $('dl').removeAttribute('open');
  if (focus) {
    const field = $<HTMLInputElement>(focus);
    // Without the scroll: on a phone the card must stay where the finger is.
    field.focus({ preventScroll: matchMedia('(min-width: 900px)').matches });
    field.select?.();
  }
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
      if (!preview) return status('We could not find this event. Check the link — a wrong code prints a dead QR.', 'warn');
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
  if (!currentQr().real) return;
  const [w, h] = SIZES[state.size].px;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  drawCard(out.getContext('2d')!, w, h, card());
  const name = `invitation-card-${state.size === 'card' ? '5x7' : state.size}`;
  if (kind === 'png') return hand(await blob(out, 'image/png'), `${name}.png`);
  const jpeg = new Uint8Array(await (await blob(out, 'image/jpeg', 0.95)).arrayBuffer());
  hand(pdfFromJpeg(jpeg, SIZES[state.size].px, SIZES[state.size].pt), `${name}.pdf`);
}

/** The line under the code follows the kind of code while it is still one of ours. */
function swapLine(to: QrMode) {
  const ours = Object.values(PRESETS).flatMap((entry) => [entry.left, entry.own]);
  if (!ours.includes(state.line)) return;
  state.line = to === 'left' ? PRESETS[state.occasion].left : PRESETS[state.occasion].own;
  $<HTMLTextAreaElement>('f-line').value = state.line;
}

function radios<K extends 'mode' | 'theme' | 'font' | 'size'>(key: K, after?: (value: Saved[K]) => void) {
  for (const input of all<HTMLInputElement>(`input[name="${key}"]`)) {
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

/** The part of the card under a pointer, the smallest first (the photo lies under everything). */
function partAt(event: MouseEvent): Region | null {
  const box = canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * pixelRatio;
  const y = (event.clientY - box.top) * pixelRatio;
  const under = regions.filter((region) => x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h);
  return under.sort((a, b) => a.w * a.h - b.w * b.h)[0] ?? null;
}

function start() {
  // A link from the app carries the event's code: /card/?code=ABCD2345.
  const fromApp = inviteCode(new URLSearchParams(location.search).get('code') ?? '');
  if (fromApp) {
    state.mode = 'left';
    state.leftLink = `${SITE.url}/j/${fromApp}`;
    if (Object.values(PRESETS).some((entry) => entry.own === state.line)) state.line = PRESETS[state.occasion].left;
  }

  radios('mode', (mode) => {
    swapLine(mode);
    state.mode = mode;
    checkInvite();
  });
  radios('theme');
  radios('font');
  radios('size');
  text('left-link', 'leftLink', checkInvite);
  text('own-link', 'ownLink');
  text('f-eyebrow', 'eyebrow');
  text('f-title', 'title');
  text('f-date', 'date');
  text('f-line', 'line');

  for (const button of all<HTMLButtonElement>('[data-tab-button]')) {
    button.addEventListener('click', () => open(button.dataset.tabButton as Tab));
  }

  for (const button of all<HTMLButtonElement>('[data-template]')) {
    button.addEventListener('click', () => {
      const template = TEMPLATES.find((entry) => entry.id === button.dataset.template)!;
      state.layout = template.layout;
      state.theme = template.theme;
      state.font = template.font;
      state.border = template.border;
      save();
      draw();
    });
  }

  const border = $<HTMLInputElement>('f-border');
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
    draw();
  });

  $('use-photo').addEventListener('click', () => {
    state.layout = 'photo';
    save();
    draw();
  });

  $<HTMLInputElement>('own-image').addEventListener('change', async (event) => {
    const picked = await pick((event.target as HTMLInputElement).files?.[0], 1600);
    if (!picked) return;
    ownQr = { kind: 'image', ...picked };
    $('own-image-name').textContent = 'Your QR code is on the card.';
    draw();
  });

  for (const button of all<HTMLButtonElement>('[data-preset]')) {
    button.setAttribute('aria-pressed', String(button.dataset.preset === state.occasion));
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
      for (const other of all<HTMLButtonElement>('[data-preset]')) other.setAttribute('aria-pressed', String(other === button));
      save();
      draw();
    });
  }

  // Download: a small menu. Without a code of the visitor's own it leads to the code instead.
  const menu = $<HTMLDetailsElement>('dl');
  menu.querySelector('summary')!.addEventListener('click', (event) => {
    if (currentQr().real) return;
    event.preventDefault();
    open('code', state.mode === 'left' ? 'left-link' : state.mode === 'link' ? 'own-link' : undefined);
    const note = $('dl-note');
    note.classList.remove('nudge');
    void note.offsetWidth;
    note.classList.add('nudge');
  });
  for (const button of all<HTMLButtonElement>('[data-download]')) {
    button.addEventListener('click', () => {
      menu.removeAttribute('open');
      void download(button.dataset.download as 'pdf' | 'png');
    });
  }
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target as Node)) menu.removeAttribute('open');
  });

  // The card itself: a part lights up under the pointer, a click opens its tool.
  canvas.addEventListener('mousemove', (event) => {
    const region = partAt(event);
    if (!region) return void (hit.hidden = true);
    hit.hidden = false;
    hit.style.left = `${region.x / pixelRatio}px`;
    hit.style.top = `${region.y / pixelRatio}px`;
    hit.style.width = `${region.w / pixelRatio}px`;
    hit.style.height = `${region.h / pixelRatio}px`;
    hit.dataset.tag = PARTS[region.part].tag;
  });
  canvas.addEventListener('mouseleave', () => (hit.hidden = true));
  canvas.addEventListener('click', (event) => {
    const region = partAt(event);
    if (region) open(PARTS[region.part].tab, PARTS[region.part].field);
  });

  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(work);
  else addEventListener('resize', draw);

  draw();
  checkInvite();

  // The faces and the sample picture arrive after the first drawing; each redraws it.
  void Promise.all(FACES.map((face) => document.fonts.load(face))).then(draw, draw);
  void image(root.dataset.photoSrc!).then((img) => {
    samplePhoto = { image: img, width: img.naturalWidth, height: img.naturalHeight };
    draw();
  }, () => undefined);
}

start();
