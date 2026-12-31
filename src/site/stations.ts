/**
 * Every `.stage` on the page is a station: a small sculpture with one poster
 * per side. This file decides how each one is turned at any moment. It never
 * moves a piece. Only the point of view changes.
 */
import { Space, type Colour, type Loaded } from '../space/space';
import { about, apart, around, between, facing, join, sides, still, undo, type Turn } from '../space/turn';
import { drawing, page, words, type Job } from '../space/posters';

const hex = (s: string): Colour => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255) as unknown as Colour;
type Ground = readonly [Colour, Colour];
const ground = (near: string, off: string): Ground => [hex(near), hex(off)];
const sun = ground('#fff6cf', '#ffc62e'), violet = ground('#efe6ff', '#b195ff'), leaf = ground('#e6ffdc', '#6fe08c'), sky = ground('#e2f4ff', '#74bfff'), coral = ground('#ffe9dc', '#ff9466'), rose = ground('#ffe4ef', '#ff90bd');
const night: Ground = ground('#1a2036', '#07080f');

const skill: [string[], string[]][] = [
  [['KOTLIN'], ['JAVA', 'DART', 'PYTHON', 'SQL']],
  [['ANDROID'], ['JETPACK COMPOSE', 'ANDROID TV', 'FLUTTER']],
  [['OFFLINE FIRST'], ['CLEAN ARCHITECTURE', 'MVVM', 'MVI', 'ROOM', 'REST', 'WEBSOCKETS']],
  [['PAYMENTS'], ['NFC', 'PAX', 'WORLDLINE', 'PINELABS', 'MOSAMBEE']],
  [['CI/CD'], ['GITHUB ACTIONS', 'JUNIT', 'MOCKK', 'CODE REVIEW']]
];
const projects = ['onedi-transit', 'onedi-smart-pos', 'onedi-media', 'chandini-dsr'], figures = ['10+', '1,000+', '99.9%', '28%', '40%+', '2'], fields = [leaf, coral, sky, rose];
type Make = (el: HTMLElement, w: number, h: number, scale: number) => Job[];
interface Plan { views: Turn[]; grounds: Ground[]; faces: Make[]; tour?: number }
const lone = (make: Make, g: Ground): Plan => ({ views: [still], grounds: [g], faces: [make] });
const art = (name: string): Make => (_, w, h, s) => drawing(name, w, h, s, w * .3);
function plan(name: string): Plan {
  if (name === 'hero') return { views: sides, grounds: [sun, violet, leaf, sky, coral, rose], faces: [(el, w, _, s) => page(el, s, w * .34), ...skill.map(([big, small]): Make => (_, w, h, s) => words(w, h * .96, big, small, s, w * .34))], tour: 2.5 };
  if (name === 'work') return { views: around, grounds: fields, faces: projects.map(art), tour: 3.4 };
  if (name === 'record') return { views: sides, grounds: [sun, coral, leaf, sky, violet, rose], faces: figures.map((f): Make => (_, w, h, s) => words(w, h * .96, [f], [], s, w * .3)), tour: 2.4 };
  if (name === 'stack') return { views: around.slice(0, 2), grounds: [leaf, violet], faces: [['ANDROID'], ['ANY STACK']].map((t): Make => (_, w, h, s) => words(w, h, t, [], s, w * .34)) };
  if (name === 'sync') return lone((_, w, h, s) => words(w, h, ['IN SYNC'], [], s, w * .34), sky);
  if (projects.includes(name)) return lone(art(name), fields[projects.indexOf(name)]);
  return lone((el, w, _, s) => page(el, s, w * .34), name === 'contact' ? coral : sun);
}

export interface Station {
  el: HTMLElement; name: string; plan: Plan; section: HTMLElement; plates: (Loaded[] | undefined)[]; jobs?: Job[]; done: Loaded[]; w: number; h: number;
  view: Turn; from: Turn; to: Turn; clock: number; span: number; eager: boolean; face: number;
  held: boolean; tour: number; wait: number; onface?: (face: number) => void;
}
const smooth = (t: number): number => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a: Colour, b: Colour, t: number): Colour => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export class Stations {
  /** How far leaning moves the view. Phones get more, because the whole phone leans. */
  reach = 1; list: Station[]; top = ''; pointer = [0, 0]; private lean = [0, 0]; private time = 0; private dusk = 0; private slow = 0; private limit = 2;
  constructor(private space: Space, stages: HTMLElement[]) {
    this.list = stages.map(el => { const p = plan(el.dataset.space!); return { el, name: el.dataset.space!, plan: p, section: el.closest<HTMLElement>('section, main') ?? el, plates: [], done: [], w: 0, h: 0, view: still, from: still, to: still, clock: 1, span: 1, eager: false, face: 0, held: false, tour: p.tour ? p.views.length : 0, wait: 0 }; });
  }
  find(name: string): Station | undefined { return this.list.find(s => s.name === name && s.el.offsetWidth > 0); }
  /** Turns a station to one of its sides. */
  turn(s: Station, face: number, quick = false): void { s.face = face; s.el.dataset.face = String(face); s.onface?.(face); this.aim(s, s.plan.views[face], quick); }
  aim(s: Station, to: Turn, quick = false): void { s.from = s.view; s.to = to; s.clock = 0; s.eager = quick; s.span = (quick ? .55 : .75) + apart(s.view, to) * .5; }
  /** Shows a point between two neighbouring sides, for a finger that is halfway through a swipe. */
  follow(s: Station, at: number): void {
    const n = s.plan.views.length, i = Math.floor(at), wrap = (k: number): number => (k % n + n) % n, face = wrap(Math.round(at));
    s.view = between(s.plan.views[wrap(i)], s.plan.views[wrap(i + 1)], at - i); s.clock = s.span; s.tour = 0;
    if (face !== s.face) { s.face = face; s.el.dataset.face = String(face); s.onface?.(face); }
  }
  /** Adds to the current view while someone drags it. */
  drag(s: Station, dx: number, dy: number): void { const k = 2.1 / Math.min(700, Math.max(300, s.w)); s.view = join(join(about(0, 1, 0, dx * k), s.name === 'work' ? still : about(1, 0, 0, dy * k)), s.view); s.clock = s.span; }
  /** Lets go: carry on a little, then settle on the nearest side that reads. */
  release(s: Station, vx: number, vy: number): void { const held = s.view; this.drag(s, vx * 130, vy * 130); let best = 0; s.plan.views.forEach((v, i) => { if (apart(s.view, v) < apart(s.view, s.plan.views[best])) best = i; }); s.view = held; this.turn(s, best, true); }
  clear(): void { for (const s of this.list) { [...s.plates, s.done].forEach(p => p?.forEach(q => this.space.drop(q))); s.plates = []; s.done = []; s.jobs = undefined; s.w = 0; } }
  resize(): void { this.space.resize(this.limit); this.clear(); }

  /** Does the next job for one side of a station, or all of them. */
  build(s: Station, face: number, all: boolean): void {
    if (!s.plates.length) { s.w = s.el.offsetWidth; s.h = s.el.offsetHeight; s.plates = s.plan.faces.map(() => undefined); }
    if (s.plates[face]) return;
    s.jobs ??= s.plan.faces[face](s.el, s.w, s.h, Math.min(2, this.space.ratio));
    do { const job = s.jobs.shift(); if (job) s.done.push(this.space.load(job(), 11 + face * 31 + s.done.length * 7)); } while (all && s.jobs.length);
    if (!s.jobs.length) { s.plates[face] = s.done; s.done = []; s.jobs = undefined; }
  }
  /** Draws one frame. With `calm` everything sits exactly in place. */
  frame(dt: number, calm: boolean, dark: boolean, progress: (s: Station) => number): void {
    const tall = innerHeight, wide = innerWidth; this.time += dt; dt = Math.min(dt, .05);
    // Hold back on resolution if this device cannot keep up.
    if (!calm && this.limit > 1) { this.slow = dt > .024 ? this.slow + 1 : Math.max(0, this.slow - 1.5); if (this.slow > 50) { this.limit = Math.max(1, Math.min(this.limit, this.space.ratio) * .75); this.slow = 0; this.space.resize(this.limit); } }
    for (const i of [0, 1]) this.lean[i] += (this.pointer[i] - this.lean[i]) * (1 - Math.exp(-dt * 3));
    this.dusk = calm ? Number(dark) : this.dusk + (Number(dark) - this.dusk) * (1 - Math.exp(-dt * 5));
    const seen: { s: Station; view: Turn; x: number; y: number; lens: number; fade: number; top: number; bottom: number }[] = []; const near = [0, 0, 0], off = [0, 0, 0], light = [0, 0]; let sum = 0, made = false;
    for (const s of this.list) {
      const r = s.el.getBoundingClientRect(), box = s.section.getBoundingClientRect(); if (!r.width) continue;
      const x = r.left + r.width / 2, y = r.top + r.height / 2, weight = (Math.max(0, Math.min(box.bottom, tall) - Math.max(box.top, 0)) / tall) ** 2;
      if (y < -tall * .9 || y > tall * 1.9) continue;
      // Cut one plate at a time, every other frame, so building never blocks the page.
      const missing = s.plates.length ? s.plates.findIndex(p => !p) : 0;
      if (calm) { for (const i of s.name === 'stack' ? [0, 1] : [s.face]) this.build(s, i, true); } else if (missing >= 0 && !made) { made = true; if (this.space.frames % 2) this.build(s, missing, false); }

      const middle = s.name === 'hero' || s.section.matches('.case, .lost') ? y + scrollY : tall / 2, drift = (y - middle) / tall, away = calm ? 0 : Math.sign(drift) * smooth((Math.abs(drift) - .2) / .62);
      if (s.plan.tour && !calm && !s.held && s.tour > 0 && s.clock >= s.span && Math.abs(away) < .1 && missing < 0) { s.wait += dt; if (s.wait > s.plan.tour) { s.wait = 0; s.tour--; this.turn(s, (s.face + 1) % s.plan.views.length); } }
      if (s.name === 'stack') { const t = progress(s); s.view = between(s.plan.views[0], s.plan.views[1], calm ? Number(t > .5) : smooth(t)); s.el.dataset.face = String(Number(t > .5)); }
      else if (s.clock < s.span) { s.clock = calm ? s.span : Math.min(s.span, s.clock + dt); const t = s.clock / s.span; s.view = between(s.from, s.to, s.eager ? 1 - (1 - t) ** 4 : t < .5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2); }
      const loose = Math.min(...s.plan.views.map(v => apart(s.view, v))), wake = calm ? 0 : smooth((this.time - .5) / 1.6);
      const sway = join(about(0, 1, 0, wake * (this.lean[0] * .034 * this.reach + Math.sin(this.time * .55) * .011)), about(1, 0, 0, wake * (this.lean[1] * .024 * this.reach + Math.cos(this.time * .43) * .008)));
      const view = join(sway, join(about(1, 0, 0, away * -1.05), s.view)), lens = Math.max(smooth(loose / .85), Math.abs(away) * .55) / (Math.max(r.width, r.height * .8) * .84);
      if (weight > 0) {
        // Six sides, six colours. The squares of the facings always add up to one.
        const share = s.plan.views.map(v => Math.max(0, facing(s.view, v)) ** 2), all = share.reduce((a, b) => a + b, 0) || 1;
        share.forEach((v, i) => { const [a, b] = s.plan.grounds[i], part = v / all * weight; for (const n of [0, 1, 2]) { near[n] += a[n] * part; off[n] += b[n] * part; } });
        light[0] += x / wide * weight; light[1] += Math.min(1, Math.max(0, y / tall)) * weight; sum += weight;
      }
      const fade = 1 - smooth((Math.abs(drift) - .62) / .28); if (fade > 0) seen.push({ s, view, x, y, lens, fade, top: r.top, bottom: r.bottom - (this.reach - 1) * 34 });
    }
    const tone = (c: number[], spare: Colour, dark: Colour): Colour => mix(sum ? [c[0] / sum, c[1] / sum, c[2] / sum] : spare, dark, this.dusk);
    const inner = tone(near, sun[0], night[0]), outer = tone(off, sun[1], night[1]); this.top = mix(inner, outer, .45).map(v => Math.round(v * 255)).join(' ');
    this.space.begin(inner, outer, sum ? [light[0] / sum, light[1] / sum] : [.5, .5]);
    for (const photos of [true, false]) for (const { s, view, ...place } of seen) s.plan.views.forEach((v, i) => { const plates = s.plates[i]; if (plates) this.space.draw(plates, { ...place, turn: join(view, undo(v)) }, this.dusk > .5, photos); });
  }
}
