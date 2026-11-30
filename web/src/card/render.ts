/**
 * The invitation card, drawn on a canvas. One drawing for the preview on the
 * page, the template thumbnails and the print file (PNG, PDF): what is
 * downloaded is what was seen.
 *
 * The card carries no LEFT branding (the user, 2026-11-30): the code is the
 * advertisement.
 *
 * Every length is in `u`, a hundredth of the card's width — the same unit as
 * `InviteCard.astro`'s cqw, which the classic card is modelled on.
 */

/**
 * classic — centred on paper, a fine line around it.
 * photo — a photo across the top, the words under it.
 * full — the photo is the whole card, the words in white over it.
 * editorial — large type from the left edge, the code at the foot.
 */
export type Layout = 'classic' | 'photo' | 'full' | 'editorial';
export type ThemeId = 'cream' | 'white' | 'blush' | 'sage' | 'night';
export type FontId = 'newsreader' | 'dmserif' | 'caveat';
export type SizeId = 'card' | 'a6' | 'a5';

/** What stands in the code's place. `matrix` is row-major, `count` modules a side. */
export type Qr =
  | { kind: 'modules'; count: number; matrix: Uint8Array | boolean[]; sample?: boolean }
  | { kind: 'image'; image: CanvasImageSource; width: number; height: number };

export type Card = {
  layout: Layout;
  theme: ThemeId;
  font: FontId;
  border: boolean;
  eyebrow: string;
  title: string;
  date: string;
  line: string;
  qr: Qr;
  photo: { image: CanvasImageSource; width: number; height: number } | null;
  /** 0 (top of the photo) … 1 (bottom): which part shows when it is cropped. */
  photoY: number;
};

/** A part of the drawn card, in canvas pixels: what a click on the preview lands on. */
export type Part = 'eyebrow' | 'title' | 'date' | 'line' | 'qr' | 'photo';
export type Region = { part: Part; x: number; y: number; w: number; h: number };

type Theme = { name: string; paper: string; ink: string; dark: boolean };

export const THEMES: Record<ThemeId, Theme> = {
  cream: { name: 'Cream', paper: '#f3eee6', ink: '#2b2723', dark: false },
  white: { name: 'White', paper: '#fbfaf7', ink: '#1f1c19', dark: false },
  blush: { name: 'Blush', paper: '#f1e1da', ink: '#3a2622', dark: false },
  sage: { name: 'Sage', paper: '#dfe5d8', ink: '#232a22', dark: false },
  night: { name: 'Night', paper: '#101010', ink: '#f0ede8', dark: true },
};

/** Over a photo the paper does not show: the words are always light. */
const OVER_PHOTO: Theme = { name: '', paper: '#161412', ink: '#f6f3ee', dark: true };

/** Whether a layout shows the photo, and whether the paper colour and the fine line apply. */
export const LAYOUTS: Record<Layout, { photo: boolean; paper: boolean; border: boolean }> = {
  classic: { photo: false, paper: true, border: true },
  photo: { photo: true, paper: true, border: false },
  full: { photo: true, paper: false, border: false },
  editorial: { photo: false, paper: true, border: false },
};

/** The starting points in the Templates panel: a layout, a paper and a lettering each. */
export type Template = { id: string; name: string; layout: Layout; theme: ThemeId; font: FontId; border: boolean };
export const TEMPLATES: Template[] = [
  { id: 'classic', name: 'Classic', layout: 'classic', theme: 'cream', font: 'newsreader', border: true },
  { id: 'portrait', name: 'Portrait', layout: 'photo', theme: 'cream', font: 'newsreader', border: false },
  { id: 'fullphoto', name: 'Full photo', layout: 'full', theme: 'night', font: 'newsreader', border: false },
  { id: 'editorial', name: 'Editorial', layout: 'editorial', theme: 'white', font: 'dmserif', border: false },
  { id: 'garden', name: 'Garden', layout: 'classic', theme: 'sage', font: 'newsreader', border: true },
  { id: 'midnight', name: 'Midnight', layout: 'classic', theme: 'night', font: 'dmserif', border: false },
  { id: 'lovenote', name: 'Love note', layout: 'classic', theme: 'blush', font: 'caveat', border: false },
  { id: 'evening', name: 'Evening', layout: 'photo', theme: 'night', font: 'caveat', border: false },
];

/** Print sizes: pixels at 300 dpi and the PDF page in points. */
export const SIZES: Record<SizeId, { name: string; note: string; px: [number, number]; pt: [number, number] }> = {
  card: { name: '5 × 7 in', note: 'Invitation card', px: [1500, 2100], pt: [360, 504] },
  a6: { name: 'A6', note: 'Postcard, table card', px: [1240, 1748], pt: [297.64, 419.53] },
  a5: { name: 'A5', note: 'Table sign', px: [1748, 2480], pt: [419.53, 595.28] },
};

const SERIF = '"Newsreader Variable", Georgia, serif';
const SANS = '"Inter Variable", system-ui, sans-serif';
const TITLE: Record<FontId, { family: string; weight: number; scale: number; italicAmp: boolean; leading: number }> = {
  newsreader: { family: SERIF, weight: 300, scale: 1, italicAmp: true, leading: 1.04 },
  dmserif: { family: '"DM Serif Display", Georgia, serif', weight: 400, scale: 0.92, italicAmp: false, leading: 1.06 },
  caveat: { family: '"Caveat", cursive', weight: 500, scale: 1.22, italicAmp: false, leading: 0.96 },
};

/** Faces the canvas needs; the page awaits them before the first drawing. */
export const FACES = [
  '300 40px "Newsreader Variable"',
  'italic 300 40px "Newsreader Variable"',
  'italic 400 40px "Newsreader Variable"',
  '500 20px "Inter Variable"',
  '400 40px "DM Serif Display"',
  '500 40px "Caveat"',
];

type Ctx = CanvasRenderingContext2D;
type Align = 'center' | 'left';
type Word = { text: string; font: string; width: number };
type Line = { words: Word[]; width: number };

function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Words into lines no wider than `max`; a word may carry its own font (the italic "&"). */
function wrap(ctx: Ctx, words: { text: string; font: string }[], spaceFont: string, max: number): Line[] {
  ctx.font = spaceFont;
  const space = ctx.measureText(' ').width;
  const lines: Line[] = [];
  let line: Line = { words: [], width: 0 };
  for (const word of words) {
    ctx.font = word.font;
    const width = ctx.measureText(word.text).width;
    const next = line.words.length ? line.width + space + width : width;
    if (line.words.length && next > max) {
      lines.push(line);
      line = { words: [{ ...word, width }], width };
    } else {
      line.words.push({ ...word, width });
      line.width = next;
    }
  }
  if (line.words.length) lines.push(line);
  return lines;
}

/** `x` is the centre for centred text, the left edge otherwise. */
function drawLines(ctx: Ctx, lines: Line[], spaceFont: string, x: number, top: number, lineHeight: number, align: Align = 'center') {
  ctx.font = spaceFont;
  const space = ctx.measureText(' ').width;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  lines.forEach((line, row) => {
    let at = align === 'center' ? x - line.width / 2 : x;
    const y = top + lineHeight * (row + 0.78);
    for (const word of line.words) {
      ctx.font = word.font;
      ctx.fillText(word.text, at, y);
      at += word.width + space;
    }
  });
}

function spacedWidth(ctx: Ctx, text: string, font: string, tracking: number) {
  ctx.font = font;
  const chars = [...text];
  return chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0) + tracking * (chars.length - 1);
}

/** Spaced capitals. Drawn letter by letter: `letterSpacing` is not in every browser. */
function spaced(ctx: Ctx, text: string, font: string, tracking: number, x: number, baseline: number, align: Align = 'center') {
  const total = spacedWidth(ctx, text, font, tracking);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let at = align === 'center' ? x - total / 2 : x;
  for (const char of text) {
    ctx.fillText(char, at, baseline);
    at += ctx.measureText(char).width + tracking;
  }
}

/** Spaced capitals in rows no wider than `max`. */
function spacedRows(ctx: Ctx, text: string, font: string, tracking: number, max: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (row && spacedWidth(ctx, next, font, tracking) > max) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawQr(ctx: Ctx, qr: Qr, x: number, y: number, size: number, theme: Theme, u: number) {
  const tile = theme.dark || qr.kind === 'image';
  let inner = size;
  let ox = x;
  let oy = y;
  if (tile) {
    ctx.fillStyle = qr.kind === 'image' ? '#ffffff' : theme.ink;
    roundRect(ctx, x, y, size, size, 1.6 * u);
    ctx.fill();
    const pad = size * 0.085;
    inner = size - pad * 2;
    ox = x + pad;
    oy = y + pad;
  }
  if (qr.kind === 'image') {
    const k = Math.min(inner / qr.width, inner / qr.height);
    const w = qr.width * k;
    const h = qr.height * k;
    ctx.imageSmoothingEnabled = k < 1;
    ctx.drawImage(qr.image, ox + (inner - w) / 2, oy + (inner - h) / 2, w, h);
    ctx.imageSmoothingEnabled = true;
    return;
  }
  // Whole pixels per module where the drawing is large enough, so a print has hard edges.
  const exact = inner / qr.count;
  const cell = exact >= 3 ? Math.floor(exact) : exact;
  const span = cell * qr.count;
  const left = Math.round(ox + (inner - span) / 2);
  const top = Math.round(oy + (inner - span) / 2);
  // A hair wider than the cell: neighbours must not show a seam when cells are fractional.
  const bleed = cell === exact ? 0.4 : 0;
  ctx.fillStyle = theme.dark ? '#101010' : '#1f1c19';
  for (let row = 0; row < qr.count; row++) {
    for (let col = 0; col < qr.count; col++) {
      if (qr.matrix[row * qr.count + col]) ctx.fillRect(left + col * cell, top + row * cell, cell + bleed, cell + bleed);
    }
  }
  if (qr.sample) {
    const font = `600 ${2.1 * u}px ${SANS}`;
    const tracking = 0.4 * u;
    const w = spacedWidth(ctx, 'SAMPLE', font, tracking) + 3.6 * u;
    const h = 4.6 * u;
    const bx = x + size - w * 0.62;
    const by = y - h * 0.5;
    ctx.fillStyle = '#c8553a';
    roundRect(ctx, bx, by, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = font;
    spaced(ctx, 'SAMPLE', font, tracking, bx + w / 2, by + h * 0.67);
  }
}

function cover(ctx: Ctx, photo: NonNullable<Card['photo']>, at: number, w: number, h: number) {
  const k = Math.max(w / photo.width, h / photo.height);
  const sw = w / k;
  const sh = h / k;
  const sx = (photo.width - sw) / 2;
  const sy = (photo.height - sh) * Math.min(1, Math.max(0, at));
  ctx.drawImage(photo.image, sx, sy, sw, sh, 0, 0, w, h);
}

type Block = { part?: Part; height: number; gap: number; draw: (top: number) => void };

/**
 * Draws `card` over the whole of a `width` × `height` canvas and says where
 * its parts ended up. The words shrink, a step at a time, until they fit.
 */
export function drawCard(ctx: Ctx, width: number, height: number, card: Card): Region[] {
  const u = width / 100;
  const layout = card.layout;
  const theme = layout === 'full' ? OVER_PHOTO : THEMES[card.theme];
  const ink = theme.ink;
  const title = TITLE[card.font];
  const regions: Region[] = [];
  const left = layout === 'editorial';
  const margin = 9 * u;
  const cx = width / 2;
  /** Where text is anchored: the centre line, or the left margin. */
  const ax = left ? margin : cx;
  const align: Align = left ? 'left' : 'center';
  const region = (part: Part, y: number, h: number, x = 6 * u, w = width - 12 * u) => regions.push({ part, x, y, w, h });

  ctx.save();
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, width, height);

  let top = 11 * u;
  if (layout === 'full') {
    if (card.photo) cover(ctx, card.photo, card.photoY, width, height);
    // Darker towards the foot, where the code and the last line stand.
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgba(10, 8, 6, 0.5)');
    shade.addColorStop(0.45, 'rgba(10, 8, 6, 0.34)');
    shade.addColorStop(1, 'rgba(10, 8, 6, 0.74)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    region('photo', 0, height, 0, width);
  } else if (layout === 'photo') {
    const ph = Math.round(height * 0.37);
    if (card.photo) cover(ctx, card.photo, card.photoY, width, ph);
    else {
      ctx.fillStyle = alpha(ink, 0.1);
      ctx.fillRect(0, 0, width, ph);
    }
    region('photo', 0, ph, 0, width);
    top = ph + 6.5 * u;
  } else if (layout === 'classic' && card.border) {
    const inset = 3.2 * u;
    ctx.strokeStyle = alpha(ink, 0.24);
    ctx.lineWidth = Math.max(1, 0.16 * u);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  }

  const textMax = (left ? 82 : 84) * u;

  const eyebrowBlock = (s: number, gap: number): Block | null => {
    const text = card.eyebrow.trim().toUpperCase();
    if (!text) return null;
    const size = 2.6 * s;
    const font = `500 ${size}px ${SANS}`;
    const tracking = size * 0.3;
    const rows = spacedRows(ctx, text, font, tracking, 80 * u);
    const lineHeight = size * 1.7;
    return {
      part: 'eyebrow',
      height: lineHeight * rows.length - size * 0.5,
      gap,
      draw: (y) => {
        ctx.fillStyle = ink;
        ctx.font = font;
        rows.forEach((row, index) => spaced(ctx, row, font, tracking, ax, y + size * 0.86 + lineHeight * index, align));
      },
    };
  };

  const titleBlock = (base: number, maxLines: number, gap: number): Block | null => {
    const name = card.title.trim();
    if (!name) return null;
    let size = base * title.scale;
    let lines: Line[] = [];
    let font = '';
    for (let tries = 0; tries < 16; tries++) {
      font = `${title.weight} ${size}px ${title.family}`;
      const italic = `italic 300 ${size}px ${SERIF}`;
      const words = name.split(/\s+/).map((text) => ({ text, font: title.italicAmp && text === '&' ? italic : font }));
      lines = wrap(ctx, words, font, textMax);
      if (lines.length <= maxLines && Math.max(...lines.map((line) => line.width)) <= textMax) break;
      size *= 0.92;
    }
    const lineHeight = size * title.leading;
    return {
      part: 'title',
      height: lineHeight * lines.length,
      gap,
      draw: (y) => {
        ctx.fillStyle = ink;
        drawLines(ctx, lines, font, ax, y, lineHeight, align);
      },
    };
  };

  const italicBlock = (part: Part, text: string, size: number, max: number, gap: number, x = ax, as: Align = align): Block | null => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const font = `italic 400 ${size}px ${SERIF}`;
    const lines = wrap(ctx, trimmed.split(/\s+/).map((word) => ({ text: word, font })), font, max);
    const lineHeight = size * 1.3;
    return {
      part,
      height: lineHeight * lines.length,
      gap,
      draw: (y) => {
        ctx.fillStyle = ink;
        drawLines(ctx, lines, font, x, y, lineHeight, as);
      },
    };
  };

  const total = (blocks: Block[]) => blocks.reduce((sum, block, index) => sum + block.height + (index < blocks.length - 1 ? block.gap : 0), 0);
  const place = (blocks: Block[], from: number) => {
    let y = from;
    for (const block of blocks) {
      block.draw(y);
      if (block.part && block.part !== 'qr') region(block.part, y - 1.2 * u, block.height + 2.4 * u);
      y += block.height + block.gap;
    }
  };
  const present = (blocks: (Block | null)[]) => blocks.filter((block): block is Block => block !== null);

  if (left) {
    // Editorial: the code and its line stand at the foot; the words take what is above.
    const qrSize = 30 * u;
    const qrTop = height - margin - qrSize;
    const ruleY = qrTop - 6 * u;
    ctx.fillStyle = alpha(ink, 0.3);
    ctx.fillRect(margin, ruleY, width - margin * 2, Math.max(1, 0.16 * u));
    drawQr(ctx, card.qr, margin, qrTop, qrSize, theme, u);
    region('qr', qrTop, qrSize, margin, qrSize);

    const sideX = margin + qrSize + 5.5 * u;
    const side = italicBlock('line', card.line, 4.4 * u, width - margin - sideX, 0, sideX, 'left');
    if (side) {
      const y = qrTop + qrSize - side.height;
      side.draw(y);
      region('line', y - 1.2 * u, side.height + 2.4 * u, sideX - 1.5 * u, width - margin - sideX + 3 * u);
    }

    const room = ruleY - 5 * u - (top + u);
    const build = (k: number) =>
      present([eyebrowBlock(u * k, 5 * u * k), titleBlock(17.5 * u * k, 3, 4.4 * u * k), italicBlock('date', card.date, 4.7 * u * k, textMax, 0)]);
    let blocks = build(1);
    for (let k = 0.95; total(blocks) > room && k > 0.4; k -= 0.05) blocks = build(k);
    place(blocks, top + u);
    ctx.restore();
    return regions;
  }

  const photo = layout === 'photo';
  const bottom = height - 9 * u;
  const room = bottom - top;
  const build = (k: number): Block[] => {
    const s = u * k;
    const blocks = present([
      eyebrowBlock(s, 3.6 * s),
      titleBlock((photo ? 11 : 13.5) * s, 2, 3.2 * s),
      italicBlock('date', card.date, 4.3 * s, 80 * u, (photo ? 4.2 : 5.4) * s),
    ]);
    if (!photo && blocks.length) {
      blocks.push({
        height: Math.max(1, 0.16 * u),
        gap: 5.4 * s,
        draw: (y) => {
          ctx.fillStyle = alpha(ink, 0.38);
          ctx.fillRect(cx - 5 * s, y, 10 * s, Math.max(1, 0.16 * u));
        },
      });
    }
    // The code gives way last: it must stay scannable on the smallest print.
    const qrSize = photo ? Math.max(24 * u, 27 * s) : Math.max(30 * u, 40 * s);
    blocks.push({
      part: 'qr',
      height: qrSize,
      gap: 4.4 * s,
      draw: (y) => {
        drawQr(ctx, card.qr, cx - qrSize / 2, y, qrSize, theme, s);
        region('qr', y, qrSize, cx - qrSize / 2, qrSize);
      },
    });
    const line = italicBlock('line', card.line, (photo ? 4.1 : 4.5) * s, 72 * u, 0);
    if (line) blocks.push(line);
    return blocks;
  };

  let blocks = build(1);
  for (let k = 0.96; total(blocks) > room && k > 0.5; k -= 0.04) blocks = build(k);
  place(blocks, top + Math.max(0, (room - total(blocks)) / (photo ? 2.4 : 2)));
  ctx.restore();
  return regions;
}
