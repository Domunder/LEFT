/**
 * The invitation card, drawn on a canvas. One drawing for the preview on the
 * page and for the print file (PNG, PDF): what is downloaded is what was seen.
 *
 * Every length is in `u`, a hundredth of the card's width — the same unit as
 * `InviteCard.astro`'s cqw, which this card is modelled on.
 */

export type Layout = 'classic' | 'photo';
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
  foot: string;
  qr: Qr;
  photo: { image: CanvasImageSource; width: number; height: number } | null;
  /** 0 (top of the photo) … 1 (bottom): which part shows when it is cropped. */
  photoY: number;
  /** The logo, white on transparent; tinted to the card's ink. */
  logo: CanvasImageSource | null;
};

export const THEMES: Record<ThemeId, { name: string; paper: string; ink: string; dark: boolean }> = {
  cream: { name: 'Cream', paper: '#f3eee6', ink: '#2b2723', dark: false },
  white: { name: 'White', paper: '#fbfaf7', ink: '#1f1c19', dark: false },
  blush: { name: 'Blush', paper: '#f1e1da', ink: '#3a2622', dark: false },
  sage: { name: 'Sage', paper: '#dfe5d8', ink: '#232a22', dark: false },
  night: { name: 'Night', paper: '#101010', ink: '#f0ede8', dark: true },
};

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

function drawLines(ctx: Ctx, lines: Line[], spaceFont: string, cx: number, top: number, lineHeight: number) {
  ctx.font = spaceFont;
  const space = ctx.measureText(' ').width;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  lines.forEach((line, row) => {
    let x = cx - line.width / 2;
    const y = top + lineHeight * (row + 0.78);
    for (const word of line.words) {
      ctx.font = word.font;
      ctx.fillText(word.text, x, y);
      x += word.width + space;
    }
  });
}

/** Spaced capitals, centred. Drawn letter by letter: `letterSpacing` is not in every browser. */
function spaced(ctx: Ctx, text: string, font: string, tracking: number, cx: number, baseline: number) {
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const chars = [...text];
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + tracking * (chars.length - 1);
  let x = cx - total / 2;
  chars.forEach((char, index) => {
    ctx.fillText(char, x, baseline);
    x += widths[index]! + tracking;
  });
  return total;
}

function spacedWidth(ctx: Ctx, text: string, font: string, tracking: number) {
  ctx.font = font;
  const chars = [...text];
  return chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0) + tracking * (chars.length - 1);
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

function drawQr(ctx: Ctx, qr: Qr, x: number, y: number, size: number, theme: (typeof THEMES)[ThemeId], u: number) {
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
  ctx.fillStyle = theme.dark ? '#101010' : '#1f1c19';
  for (let row = 0; row < qr.count; row++) {
    for (let col = 0; col < qr.count; col++) {
      if (!qr.matrix[row * qr.count + col]) continue;
      // A hair wider than the cell: neighbours must not show a seam when cells are fractional.
      ctx.fillRect(left + col * cell, top + row * cell, cell + (cell === exact ? 0.4 : 0), cell + (cell === exact ? 0.4 : 0));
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
    spaced(ctx, 'SAMPLE', font, tracking, bx + w / 2, by + h * 0.67);
  }
}

let tintCanvas: HTMLCanvasElement | null = null;
/** The white logo in the card's ink. */
function tinted(logo: CanvasImageSource, colour: string, px: number): HTMLCanvasElement {
  tintCanvas ??= document.createElement('canvas');
  const size = Math.max(1, Math.ceil(px));
  tintCanvas.width = size;
  tintCanvas.height = size;
  const ctx = tintCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(logo, 0, 0, size, size);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
  return tintCanvas;
}

type Block = { height: number; gap: number; draw: (top: number) => void };

/**
 * Draws `card` over the whole of a `width` × `height` canvas. The text block
 * is centred in the space it has and shrinks, a step at a time, until it fits.
 */
export function drawCard(ctx: Ctx, width: number, height: number, card: Card) {
  const u = width / 100;
  const theme = THEMES[card.theme];
  const cx = width / 2;
  const photo = card.layout === 'photo';

  ctx.save();
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, width, height);

  let top = 11 * u;
  if (photo) {
    const ph = Math.round(height * 0.37);
    if (card.photo) {
      const k = Math.max(width / card.photo.width, ph / card.photo.height);
      const sw = width / k;
      const sh = ph / k;
      const sx = (card.photo.width - sw) / 2;
      const sy = (card.photo.height - sh) * Math.min(1, Math.max(0, card.photoY));
      ctx.drawImage(card.photo.image, sx, sy, sw, sh, 0, 0, width, ph);
    } else {
      ctx.fillStyle = alpha(theme.ink, 0.1);
      ctx.fillRect(0, 0, width, ph);
    }
    top = ph + 6.5 * u;
  } else if (card.border) {
    const inset = 3.2 * u;
    ctx.strokeStyle = alpha(theme.ink, 0.24);
    ctx.lineWidth = Math.max(1, 0.16 * u);
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  }

  // The foot: the logo and one spaced line, always at the same place.
  const footBase = height - 6.2 * u;
  const footFont = `500 ${2.2 * u}px ${SANS}`;
  const footText = card.foot.toUpperCase();
  const footTrack = 0.48 * u;
  const footInk = alpha(theme.ink, 0.55);
  const logoSize = card.logo ? 3.4 * u : 0;
  const logoGap = card.logo ? 1.5 * u : 0;
  const footWidth = spacedWidth(ctx, footText, footFont, footTrack);
  if (card.logo) {
    ctx.drawImage(tinted(card.logo, footInk, logoSize), cx - (footWidth + logoSize + logoGap) / 2, footBase - logoSize * 0.82, logoSize, logoSize);
  }
  ctx.fillStyle = footInk;
  spaced(ctx, footText, footFont, footTrack, cx + (logoSize + logoGap) / 2, footBase);

  const bottom = height - 12.5 * u;
  const room = bottom - top;
  const title = TITLE[card.font];

  const build = (k: number): Block[] => {
    const s = u * k;
    const blocks: Block[] = [];
    const ink = theme.ink;

    const eyebrow = card.eyebrow.trim().toUpperCase();
    if (eyebrow) {
      const size = 2.6 * s;
      const font = `500 ${size}px ${SANS}`;
      const tracking = size * 0.3;
      // Spaced capitals wrap by hand: two lines at most.
      const words = eyebrow.split(/\s+/);
      const rows: string[] = [];
      let row = '';
      for (const word of words) {
        const next = row ? `${row} ${word}` : word;
        if (row && spacedWidth(ctx, next, font, tracking) > 80 * u) {
          rows.push(row);
          row = word;
        } else row = next;
      }
      if (row) rows.push(row);
      const lineHeight = size * 1.7;
      blocks.push({
        height: lineHeight * rows.length - size * 0.5,
        gap: 3.6 * s,
        draw: (y) => {
          ctx.fillStyle = ink;
          rows.forEach((text, index) => spaced(ctx, text, font, tracking, cx, y + size * 0.86 + lineHeight * index));
        },
      });
    }

    const name = card.title.trim();
    if (name) {
      const max = 84 * u;
      let size = (photo ? 11 : 13.5) * s * title.scale;
      let lines: Line[] = [];
      let font = '';
      for (let tries = 0; tries < 14; tries++) {
        font = `${title.weight} ${size}px ${title.family}`;
        const italic = `italic 300 ${size}px ${SERIF}`;
        const words = name.split(/\s+/).map((text) => ({ text, font: title.italicAmp && text === '&' ? italic : font }));
        lines = wrap(ctx, words, font, max);
        const widest = Math.max(...lines.map((line) => line.width));
        if (lines.length <= 2 && widest <= max) break;
        size *= 0.92;
      }
      const lineHeight = size * title.leading;
      blocks.push({
        height: lineHeight * lines.length,
        gap: 3.2 * s,
        draw: (y) => {
          ctx.fillStyle = ink;
          drawLines(ctx, lines, font, cx, y, lineHeight);
        },
      });
    }

    const date = card.date.trim();
    if (date) {
      const size = 4.3 * s;
      const font = `italic 400 ${size}px ${SERIF}`;
      const lines = wrap(ctx, date.split(/\s+/).map((text) => ({ text, font })), font, 80 * u);
      const lineHeight = size * 1.28;
      blocks.push({
        height: lineHeight * lines.length,
        gap: (photo ? 4.2 : 5.4) * s,
        draw: (y) => {
          ctx.fillStyle = ink;
          drawLines(ctx, lines, font, cx, y, lineHeight);
        },
      });
    }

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
      height: qrSize,
      gap: 4.4 * s,
      draw: (y) => drawQr(ctx, card.qr, cx - qrSize / 2, y, qrSize, theme, s),
    });

    const text = card.line.trim();
    if (text) {
      const size = (photo ? 4.1 : 4.5) * s;
      const font = `italic 400 ${size}px ${SERIF}`;
      const lines = wrap(ctx, text.split(/\s+/).map((word) => ({ text: word, font })), font, 72 * u);
      const lineHeight = size * 1.3;
      blocks.push({
        height: lineHeight * lines.length,
        gap: 0,
        draw: (y) => {
          ctx.fillStyle = ink;
          drawLines(ctx, lines, font, cx, y, lineHeight);
        },
      });
    }
    return blocks;
  };

  const total = (blocks: Block[]) => blocks.reduce((sum, block, index) => sum + block.height + (index < blocks.length - 1 ? block.gap : 0), 0);
  let blocks = build(1);
  for (let k = 0.96; total(blocks) > room && k > 0.5; k -= 0.04) blocks = build(k);

  let y = top + Math.max(0, (room - total(blocks)) / (photo ? 2.4 : 2));
  for (const block of blocks) {
    block.draw(y);
    y += block.height + block.gap;
  }
  ctx.restore();
}
