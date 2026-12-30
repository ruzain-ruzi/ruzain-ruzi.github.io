import { Queue, mountDemo } from './queue';
import type { Field } from '../field/field';

declare global { interface Window { __field?: Field } }
const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string): T | null => document.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string): T[] => [...document.querySelectorAll<T>(s)];
const moving = (): boolean => root.classList.contains('moving');

// Addresses from earlier versions of the site.
const old: Record<string, string> = { home: 'start', about: 'experience', projects: 'work', expertise: 'skills', architecture: 'skills', recruiter: 'start', settings: 'start', resume: 'resumes', transit: 'onedi-transit', payments: 'onedi-smart-pos', screens: 'onedi-media', field: 'chandini-dsr', tunnel: 'offline' };
function redirect(): void { const id = location.hash.slice(1), to = old[id] ?? (id.startsWith('skill-') ? 'skills' : ''); if (!to || document.getElementById(id)?.closest('main')) return; history.replaceState(null, '', `#${to}`); document.getElementById(to)?.scrollIntoView({ behavior: 'instant' }); }

const queue = new Queue(); let sent = 0; queue.addEventListener('sent', () => { sent++; });
const demo = $('.demo'), canvas = $<HTMLCanvasElement>('#field')!, stages = $$('.stage'), shapes = stages.map(s => s.dataset.shape!);
let field: Field | undefined, active = 0, zoom = 1, last = 0, frame = 0, colours = '', here: string | undefined;

/** Which stage the field belongs to now. On wide screens it glides from one to the next. */
function locate(): { i: number; x: number; y: number; size: number; rest: boolean } | null {
  const wide = innerWidth >= 1000, mid = innerHeight / 2, boxes = stages.map(s => { const r = s.getBoundingClientRect(); const size = Math.min(r.width * 1.06, r.height); return { x: r.left + r.width / 2, y: s.matches('.face') ? r.bottom - size / 2 : r.top + r.height / 2, size, top: r.top, bottom: r.bottom }; });
  let i = 0; for (let k = 1; k < boxes.length; k++) if (Math.abs(boxes[k].y - mid) < Math.abs(boxes[i].y - mid)) i = k;
  const at = boxes[i]; if (!at) return null;
  if (!wide) return at.bottom < -40 || at.top > innerHeight + 40 ? null : { i, ...at, rest: true };
  const j = at.y > mid ? i - 1 : i + 1, to = boxes[j]; if (!to) return at.bottom < -at.size || at.top > innerHeight + at.size ? null : { i, ...at, rest: true };
  const f = Math.abs(mid - at.y) / Math.abs(to.y - at.y), e = Math.min(1, Math.max(0, (f - .22) / .56)), k = e * e * (3 - 2 * e);
  return { i, x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k, size: at.size + (to.size - at.size) * k, rest: k === 0 };
}
const rgb = (el: Element): string => getComputedStyle(el).color;
const parts = (c: string): number[] => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(v => Number(v) / 255);
function draw(dt: number, snap: boolean): void {
  const spot = locate(); if (spot) active = spot.i;
  const id = stages[active]?.closest('section')?.id; root.classList.toggle('hot', id === 'contact'); const panel = queue.online ? null : demo?.getBoundingClientRect(); root.classList.toggle('dark', !!panel && panel.top < innerHeight && panel.bottom > 0 && id !== 'contact');
  if (id !== here) { here = id; for (const a of $$('.bar nav a')) { if (id && a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); } }
  if (!field) return; if (!spot) { field.clear(); return; }
  const c = rgb(document.body) + rgb(canvas); if (c !== colours) { colours = c; field.colours(parts(rgb(document.body)), parts(rgb(canvas))); }
  Object.assign(field.pulse, { waiting: queue.waiting, online: queue.online, sent });
  // Skill shapes stand a little back so they leave room for the name.
  const near = stages[spot.i].matches('.face') && shapes[spot.i] !== 'portrait' && innerWidth >= 1000 ? .74 : 1; zoom = snap ? near : zoom + (near - zoom) * (1 - Math.exp(-dt * 6));
  field.show(shapes[spot.i]); field.place(spot.x, spot.y, spot.size * zoom); field.frame(dt, snap);
  // The photograph is what people see at rest. Dots carry it from one shape to the next.
  root.classList.toggle('dots', !(shapes[spot.i] === 'portrait' && spot.rest && field.settled && zoom > .995));
}
function loop(now: number): void { frame = 0; const dt = Math.max(0, now - last) / 1000; last = now; draw(dt, false); if (moving() && !document.hidden) frame = requestAnimationFrame(loop); }
/** Keeps the loop alive when motion is on, or draws once when it is off. */
let pending = 0;
function wake(): void {
  if (moving()) { if (!frame && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } }
  else if (!pending) pending = requestAnimationFrame(() => { pending = 0; draw(.016, true); });
}
function setShape(selector: string, shape: string): void { const i = stages.findIndex(s => s.matches(selector)); if (i < 0) return; shapes[i] = shape; wake(); }

// Pointing at a skill turns the portrait into it. A click or tap keeps it there.
const skills = $$('.skills li'); let kept: HTMLElement | null = null;
function light(li: HTMLElement | null): void { const on = li ?? kept; skills.forEach(s => { s.classList.toggle('on', s === on); s.querySelector('button')!.setAttribute('aria-pressed', String(s === kept)); }); setShape('.face', on?.dataset.form ?? 'portrait'); }
for (const li of skills) {
  li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') light(li); });
  li.addEventListener('click', () => { kept = kept === li ? null : li; light(kept); });
}
$('.skills')?.addEventListener('pointerleave', () => light(null));

// One project is open at a time, and the field shows it.
const projects = $$('.projects li');
function open(li: HTMLElement): void { projects.forEach(p => { p.classList.toggle('open', p === li); p.querySelector('button')!.setAttribute('aria-expanded', String(p === li)); }); setShape('#work .stage', li.dataset.form!); }
for (const li of projects) li.querySelector('button')!.addEventListener('click', () => { open(li); setTimeout(() => { const box = li.getBoundingClientRect(); if (box.top < 64 && box.bottom > 64) li.scrollIntoView({ block: 'nearest' }); }, 460); });
function openLinked(): void { const li = projects.find(p => `#${p.id}` === location.hash); if (li) open(li); }
openLinked(); addEventListener('hashchange', openLinked);

const figures = $$('.record li');
for (const li of figures) for (const type of ['pointerenter', 'click']) li.addEventListener(type, () => { figures.forEach(f => f.classList.toggle('on', f === li)); setShape('#experience .stage', `figure:${li.dataset.figure}`); });
if (figures[0]) shapes[stages.findIndex(s => s.matches('#experience .stage'))] = `figure:${figures[0].dataset.figure}`;

if ($('#pay')) mountDemo(queue);
queue.addEventListener('change', wake);
const tabs = $$<HTMLButtonElement>('[data-code]');
const pick = (name: string): void => tabs.forEach(t => { const on = t.dataset.code === name; t.setAttribute('aria-pressed', String(on)); $(`#code-${t.dataset.code}`)!.hidden = !on; });
tabs.forEach(t => t.addEventListener('click', () => pick(t.dataset.code!))); if (tabs[0]) pick('kotlin');

const motion = $<HTMLButtonElement>('#motion')!, label = motion.querySelector('span')!;
const say = (): void => { label.textContent = moving() ? 'Stop motion' : 'Start motion'; motion.querySelector('path')!.setAttribute('d', moving() ? 'M8 5v14M16 5v14' : 'M7 4.5v15l12-7.5z'); };
const setMotion = (on: boolean): void => { root.classList.toggle('moving', on); root.classList.toggle('calm', !on); say(); wake(); };
motion.hidden = false; say();
motion.addEventListener('click', () => { const on = !moving(); try { localStorage.setItem('motion', on ? 'on' : 'still'); } catch { /* The choice lasts for this visit. */ } setMotion(on); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => setMotion(!e.matches));

addEventListener('scroll', wake, { passive: true });
addEventListener('resize', () => { field?.resize(); wake(); });
document.addEventListener('visibilitychange', wake);
addEventListener('hashchange', redirect);
addEventListener('pointermove', e => { if (moving()) field?.point(e.clientX, e.clientY, true); }, { passive: true });
for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, e => { if (e.pointerType !== 'mouse') field?.point(0, 0, false); });
root.addEventListener('pointerleave', () => field?.point(0, 0, false));

redirect(); wake();
async function start(): Promise<void> {
  try {
    const face = new Image(); face.src = '/assets/face.png';
    const [{ Field }] = await Promise.all([import('../field/field'), face.decode(), document.fonts.load('800 40px "Mona Sans"')]);
    field = new Field(canvas, face, innerWidth < 1000 ? 140 : 184); window.__field = field;
    canvas.addEventListener('webglcontextlost', () => { field = undefined; root.classList.remove('drawn', 'dots'); root.classList.add('flat'); });
    root.classList.add('drawn'); wake();
  } catch { root.classList.add('flat'); }
}
if (document.readyState === 'complete') void start(); else addEventListener('load', () => void start());
