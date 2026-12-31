/**
 * Turns words, page elements and drawings into plates. All sizes are CSS pixels.
 * Each plate comes as a job, so the caller can spread the work over many frames.
 */
import type { Colour, Plate } from './space';

export type Job = () => Plate;
const CAP = .74, SPACING = -.03;
const font = (size: number): string => `800 expanded ${size}px "Mona Sans"`;
const surface = (w: number, h: number, scale: number): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } => {
  const s = Math.min(scale, 4096 / Math.max(w, h)), canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(w * s)); canvas.height = Math.max(1, Math.round(h * s));
  const c = canvas.getContext('2d', { willReadFrequently: true })!; c.scale(canvas.width / w, canvas.height / h); return { canvas, c };
};
const set = (c: CanvasRenderingContext2D, size: number): void => { c.font = font(size); if ('fontStretch' in c) c.fontStretch = 'expanded'; if ('letterSpacing' in c) c.letterSpacing = `${SPACING * size}px`; };
const ruler = document.createElement('canvas').getContext('2d')!;
/** Width of a line at a font size of 1. */
const measure = (text: string): number => { set(ruler, 100); return ruler.measureText(text).width / 100 - SPACING; };

/** One line of type. x is its left edge and y its baseline, both from the middle of the poster. */
function line(text: string, x: number, y: number, size: number, scale: number, depth: number, pieces: number, ink?: Colour): Plate {
  // Small type hangs closer together, so it stays as readable as the large.
  depth = Math.min(depth, size * 1.25);
  const w = measure(text) * size, pad = Math.ceil(size * .09), box = { x: x - pad, y: y - size * CAP - pad, w: w + pad * 2, h: size * (CAP + .06) + pad * 2 };
  const { canvas, c } = surface(box.w, box.h, scale); c.fillStyle = '#000'; c.fillRect(0, 0, box.w, box.h); c.fillStyle = '#fff'; set(c, size); c.fillText(text, pad, pad + size * CAP);
  return { ...box, source: canvas, kind: 'ink', pieces, depth, ink };
}
/** A word as wide as the poster, with the rest of the list set to the same width under it. */
export function words(w: number, h: number, big: string[], small: string[], scale: number, depth: number, ink?: Colour): Job[] {
  const total = (sizes: number[]): number => sizes.reduce((s, v) => s + v * CAP, 0) + gap * (sizes.length - 1), gap = Math.min(w, h * 2) * .038;
  // A tall poster stacks every word, so a phone gets type as large as its width allows.
  const tall = h > w * .62; if (tall) big = big.flatMap(t => t.split(' '));
  let best: { rows: string[]; sizes: number[]; high: number } | undefined;
  const fit = (rows: string[]): void => { const sizes = rows.map(t => w / measure(t)), high = total(sizes); if (!best || (high <= h && high > best.high) || (best.high > h && high < best.high)) best = { rows, sizes, high }; };
  for (let n = small.length ? 1 : 0; n <= (tall ? small.length : Math.min(3, small.length)); n++) {
    const rows = [...big]; let from = 0; const letters = small.join(' ').length;
    for (let r = 0; r < n; r++) { let to = from + 1; const goal = letters * (r + 1) / n; while (to < small.length - (n - r - 1) && small.slice(0, to + 1).join(' ').length <= goal + 3) to++; if (r === n - 1) to = small.length; rows.push(small.slice(from, to).join('  ')); from = to; }
    fit(rows);
  }
  // Still room to spare: break the longest entry in two.
  if (tall && small.length) { const long = small.filter(t => t.includes(' ')).sort((a, b) => b.length - a.length)[0]; if (long) fit([...big, ...small.flatMap(t => t === long ? t.split(' ') : [t])]); }
  const { rows, sizes, high } = best!, k = Math.min(1, (h - gap * (rows.length - 1)) / (high - gap * (rows.length - 1))); let y = -(high - gap * (rows.length - 1)) * k / 2 - gap * (rows.length - 1) / 2;
  return rows.map((text, i) => { const size = sizes[i] * k; y += size * CAP; const base = y; y += gap; return () => line(text, -w * k / 2, base, size, scale, depth, i < big.length ? 30 : 16, ink); });
}
/** Reads the type and the photograph straight off the page, so the swap cannot be seen. */
export function page(stage: HTMLElement, scale: number, depth: number): Job[] {
  const area = stage.getBoundingClientRect(), mx = area.left + area.width / 2, my = area.top + area.height / 2, out: Job[] = [];
  for (const el of stage.querySelectorAll<HTMLElement>('img, [data-line]')) {
    const r = el.getBoundingClientRect(); if (!r.width) continue; const x = r.left - mx, y = r.top - my;
    if (el instanceof HTMLImageElement) {
      // Always the photograph's own proportions, whatever box the layout gives it.
      const k = Math.min(r.width / el.naturalWidth, r.height / el.naturalHeight), w = el.naturalWidth * k, h = el.naturalHeight * k, px = x + (r.width - w) / 2, py = y + r.height - h;
      out.push(() => ({ x: px, y: py, w, h, source: el, kind: 'photo', pieces: 22, depth: depth * .8, keep: [px + w * .2, py + h * .1, w * .6, h * .62] })); continue;
    }
    const size = parseFloat(getComputedStyle(el).fontSize), high = parseFloat(getComputedStyle(el).lineHeight); const text = el.textContent!.trim().toUpperCase(); out.push(() => line(text, x, y + high / 2 + size * .385, size, scale, depth, size > 90 ? 28 : 16));
  }
  return out;
}

const C = '#19b5e6', M = '#ff4f8f', Y = '#ffd21f', K = '#0c0a14';
type Draw = (c: CanvasRenderingContext2D) => void;
/** x, y, w, h, depth from the poster, pieces, drawing. Drawn on a 1200 by 520 board. */
type Part = [number, number, number, number, number, number, Draw];
const block = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string): void => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const hole = (c: CanvasRenderingContext2D, draw: () => void): void => { c.save(); c.globalCompositeOperation = 'destination-out'; draw(); c.restore(); };
const type = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string): void => { set(c, size); c.fillStyle = fill; c.fillText(text, x, y); };
const waves = (c: CanvasRenderingContext2D, x: number, y: number, from: number, colour: string, width = 16): void => { c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, y, from + i * 38, -.72, .72); c.stroke(); } };

const drawings: Record<string, Part[]> = {
  // A bus, a tapped card and a ticket validator.
  'onedi-transit': [
    [20, 70, 760, 380, -120, 14, c => { block(c, 0, 0, 760, 320, 46, Y); hole(c, () => { for (let i = 0; i < 4; i++) block(c, 40 + i * 140, 50, 118, 120, 14, K); block(c, 610, 50, 112, 216, 14, K); }); for (let i = 0; i < 4; i++) block(c, 40 + i * 140, 50, 118, 120, 14, C); block(c, 610, 50, 112, 216, 14, C); block(c, 0, 206, 580, 22, 0, K); for (const x of [170, 560]) { disc(c, x, 316, 62, K); hole(c, () => disc(c, x, 316, 24, K)); } }],
    [840, 20, 300, 480, 130, 9, c => { block(c, 118, 300, 64, 180, 0, K); block(c, 0, 0, 300, 330, 44, K); hole(c, () => block(c, 30, 30, 240, 200, 20, K)); block(c, 30, 30, 240, 200, 20, C); c.strokeStyle = K; c.lineWidth = 30; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(94, 132); c.lineTo(134, 174); c.lineTo(212, 84); c.stroke(); hole(c, () => block(c, 80, 264, 140, 26, 13, K)); }],
    [610, 210, 300, 230, 300, 5, c => { c.translate(150, 115); c.rotate(-.24); block(c, -135, -86, 270, 172, 22, M); block(c, -135, -52, 270, 34, 0, K); block(c, -106, 14, 56, 42, 8, Y); }]
  ],
  // A payment terminal printing a receipt, with parking and prepaid beside it.
  'onedi-smart-pos': [
    [380, 0, 330, 520, 60, 12, c => { block(c, 0, 90, 330, 430, 48, K); hole(c, () => { block(c, 34, 124, 262, 150, 18, K); for (let i = 0; i < 9; i++) block(c, 40 + (i % 3) * 88, 304 + Math.floor(i / 3) * 62, 72, 44, 14, K); }); block(c, 34, 124, 262, 150, 18, C); block(c, 216, 428, 72, 44, 14, M); type(c, 'PAID', 78, 222, 66, K); }],
    [440, 0, 210, 120, -160, 4, c => { block(c, 0, 0, 210, 120, 0, Y); block(c, 28, 26, 154, 12, 0, K); block(c, 28, 54, 100, 12, 0, K); block(c, 28, 82, 128, 12, 0, K); }],
    [40, 110, 300, 300, -240, 8, c => { block(c, 0, 0, 300, 300, 60, C); set(c, 260); hole(c, () => { c.fillStyle = '#000'; c.fillText('P', 66, 246); }); }],
    [760, 130, 400, 270, 240, 8, c => { c.translate(200, 135); c.rotate(.13); block(c, -180, -112, 360, 224, 28, M); block(c, -146, -30, 70, 54, 10, Y); block(c, -146, 56, 200, 16, 0, K); waves(c, 46, -34, 20, K, 14); }]
  ],
  // A departures screen with an advertising strip.
  'onedi-media': [
    [30, 0, 800, 400, 0, 18, c => { block(c, 150, 0, 22, 60, 0, K); block(c, 628, 0, 22, 60, 0, K); block(c, 0, 50, 800, 350, 30, K); hole(c, () => { block(c, 28, 78, 744, 92, 12, K); set(c, 74); c.fillText('KOCHI', 52, 258); c.fillText('MUNNAR', 52, 356); }); block(c, 28, 78, 744, 92, 12, Y); type(c, 'ALUVA', 52, 151, 74, K); type(c, '2', 676, 151, 74, K); type(c, '7', 676, 258, 74, C); type(c, '12', 642, 356, 74, C); }],
    [870, 50, 300, 440, 230, 8, c => { block(c, 0, 0, 300, 440, 30, M); disc(c, 150, 160, 92, Y); hole(c, () => { c.beginPath(); c.moveTo(122, 112); c.lineTo(202, 160); c.lineTo(122, 208); c.fill(); }); block(c, 40, 300, 220, 24, 0, K); block(c, 40, 344, 150, 24, 0, K); }],
    [120, 424, 620, 90, -220, 6, c => { for (let i = 0; i < 7; i++) { disc(c, 40 + i * 90, 24, 22, i % 3 ? C : M); block(c, 6 + i * 90, 50, 68, 40, 20, i % 3 ? C : M); } }]
  ],
  // Visits on the road, joined up with the ledger at the office.
  'chandini-dsr': [
    [20, 10, 740, 500, -200, 14, c => { c.strokeStyle = C; c.lineWidth = 15; for (let i = 0; i < 6; i++) { c.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, r = 1 + .15 * Math.sin(t * 3 + i * .5) + .07 * Math.sin(t * 5); c.lineTo(370 + Math.cos(t) * (40 + i * 45) * r * 1.08, 250 + Math.sin(t) * (24 + i * 32) * r); } c.closePath(); c.stroke(); } }],
    [70, 60, 700, 400, 60, 10, c => { c.strokeStyle = K; c.lineWidth = 20; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(60, 330); c.bezierCurveTo(160, 120, 250, 380, 350, 210); c.bezierCurveTo(430, 80, 520, 300, 680, 150); c.stroke(); for (const [x, y] of [[60, 330], [226, 262], [420, 168]]) { disc(c, x, y, 40, M); hole(c, () => disc(c, x, y, 14, K)); disc(c, x, y, 14, K); } }],
    [800, 30, 360, 460, 230, 10, c => { block(c, 0, 0, 360, 460, 26, Y); block(c, 0, 0, 360, 74, 26, K); for (let i = 0; i < 5; i++) { block(c, 34, 116 + i * 66, 150 + (i * 37) % 60, 18, 0, K); block(c, 262, 112 + i * 66, 64, 26, 0, i === 3 ? M : C); } }]
  ]
};
/** Where the same parts go on an 800 by 760 board: x, y, size. */
const upright: Record<string, [number, number, number][]> = {
  'onedi-transit': [[0, 0, 1.05], [470, 300, .95], [90, 420, 1.3]],
  'onedi-smart-pos': [[165, 60, 1.3], [243, 60, 1.3], [0, 130, .8], [470, 440, .82]],
  'onedi-media': [[0, 0, 1], [530, 425, .76], [0, 505, .8]],
  'chandini-dsr': [[0, 0, 1], [50, 50, 1], [460, 345, .9]]
};
export function drawing(name: string, w: number, h: number, scale: number, depth: number): Job[] {
  const tall = h > w * .62, wide = tall ? 800 : 1200, high = tall ? 760 : 520, k = Math.min(w / wide, h / high);
  return drawings[name].map(([left, top, pw, ph, lift, pieces, draw], i) => () => { const [x, y, z] = tall ? upright[name][i] : [left, top, 1], s = k * z * scale, { canvas, c } = surface(pw, ph, s); draw(c); return { x: (x - wide / 2) * k, y: (y - high / 2) * k, w: pw * k * z, h: ph * k * z, source: canvas, kind: 'film' as const, pieces, depth: depth * .2, lift: lift * k * 1.3 }; });
}
