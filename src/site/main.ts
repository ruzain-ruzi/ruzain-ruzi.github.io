import { Queue, mountDemo } from './queue';
import type { Station, Stations } from './stations';
import { about, join, still } from '../space/turn';

declare global { interface Window { __space?: { frames: number; stations: Stations } } }
const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string): T | null => document.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document): T[] => [...from.querySelectorAll<T>(s)];
const moving = (): boolean => root.classList.contains('moving');

// Addresses from earlier versions of the site.
const old: Record<string, string> = { home: 'start', about: 'experience', projects: 'work', expertise: 'skills', architecture: 'skills', recruiter: 'start', settings: 'start', resume: 'resumes', transit: 'onedi-transit', payments: 'onedi-smart-pos', screens: 'onedi-media', field: 'chandini-dsr', tunnel: 'offline' };
function redirect(): void { const id = location.hash.slice(1), to = old[id] ?? (id.startsWith('skill-') ? 'skills' : ''); if (!to || document.getElementById(id)?.closest('main')) return; history.replaceState(null, '', `#${to}`); document.getElementById(to)?.scrollIntoView({ behavior: 'instant' }); }

const phone = matchMedia('(max-width: 699px)');
const queue = new Queue(), demo = $('.demo'), bar = $('.bar')!, sections = $$('main > section'), links = $$('.bar nav a');
let stations: Stations | undefined, last = 0, frame = 0, pending = 0, tint = '', here: string | undefined;

/** How far the "any stack" banner has travelled up the screen. */
const progress = (s: Station): number => { const r = s.el.getBoundingClientRect(); return (.66 - (r.top + r.height / 2) / innerHeight) / .3; };
function draw(dt: number, calm: boolean): void {
  const mid = innerHeight / 2, id = sections.find(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; })?.id;
  root.classList.toggle('away', scrollY > 8);
  if (id !== here) { here = id; for (const a of links) if (id && a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }
  const panel = queue.online ? null : demo?.getBoundingClientRect(), dark = !!panel && panel.top < innerHeight && panel.bottom > 0 && id !== 'contact'; root.classList.toggle('dark', dark);
  if (!stations) return; stations.frame(dt, calm, dark, progress);
  // The bar borrows the colour of the ground behind it.
  if (stations.top !== tint) { tint = stations.top; bar.style.setProperty('--here', `rgb(${tint} / .93)`); }
}
function loop(now: number): void { frame = 0; const dt = Math.max(0, now - last) / 1000; last = now; draw(dt, false); if (moving() && !document.hidden) frame = requestAnimationFrame(loop); }
/** Keeps the loop alive when motion is on, or draws once when it is off. */
function wake(): void {
  if (moving()) { if (!frame && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } }
  else if (!pending) pending = requestAnimationFrame(() => { pending = 0; draw(0, true); });
}

/** Joins a list under a stage to the sides of its sculpture. */
function connect(name: string, list: HTMLElement[], first: number): void {
  const s = stations!.find(name); if (!s) return; let kept = 0, timer = 0;
  const go = (face: number): void => { clearTimeout(timer); s.tour = 0; if (s.face !== face) { stations!.turn(s, face); wake(); } };
  const detail = first ? $('.detail') : null, summary = detail?.textContent ?? '';
  s.onface = face => { if (detail) detail.textContent = list[face - first]?.querySelector('p')?.textContent ?? summary; list.forEach((li, i) => { const on = i + first === face; li.classList.toggle('on', on); li.querySelector('button')?.setAttribute('aria-pressed', String(on)); }); };
  list.forEach((li, i) => {
    const face = i + first;
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = window.setTimeout(() => go(face), 90); } });
    li.addEventListener('focusin', () => { if (li.querySelector(':focus-visible') && !first) go(face); });
    li.querySelector('button')?.addEventListener('click', () => { kept = kept === face ? 0 : face; go(kept); });
    li.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); if (first) timer = window.setTimeout(() => go(kept), 700); } });
  });
  s.onface(s.face);
}
/** On a phone, projects and results are decks. Swiping one turns the sculpture with the finger. */
const decks = new Map<string, HTMLElement>();
function deck(name: string, list: HTMLElement): void {
  const s = stations!.find(name); if (!s) return; decks.set(name, list); const n = s.plan.views.length - 1;
  list.addEventListener('scroll', () => { if (!phone.matches || !stations) return; const at = Math.min(n, Math.max(0, list.scrollLeft / Math.max(1, list.scrollWidth - list.clientWidth) * n)); stations.follow(s, moving() ? at : Math.round(at)); wake(); }, { passive: true });
}
const deckTo = (list: HTMLElement, face: number, n: number): void => list.scrollTo({ left: (list.scrollWidth - list.clientWidth) * face / n, behavior: moving() ? 'smooth' : 'instant' });
/** Touch: the skills go forward and back like a story. Swipe, or tap either side. */
function swipe(s: Station): void {
  let id = -1, x0 = 0, x = 0, vx = 0, at = 0, begun = 0, face = 0, from = 0;
  s.el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !e.isPrimary) return; id = e.pointerId; x0 = x = e.clientX; vx = 0; at = begun = e.timeStamp; face = s.face; s.held = true; const list = decks.get(s.name); if (list && phone.matches) { from = list.scrollLeft; list.style.scrollSnapType = 'none'; } });
  s.el.addEventListener('pointermove', e => { if (e.pointerId !== id || !stations) return; const dt = Math.max(1, e.timeStamp - at); vx = vx * .6 + (e.clientX - x) / dt * .4; x = e.clientX; at = e.timeStamp; const list = decks.get(s.name); if (!moving() || Math.abs(x - x0) < 6) return; if (list && phone.matches) list.scrollLeft = from - (x - x0) * 1.2; else stations.follow(s, face - Math.max(-1, Math.min(1, (x - x0) / (s.w * .8)))); });
  const drop = (e: PointerEvent): void => {
    if (e.pointerId !== id || !stations) return; id = -1; s.held = false; const dx = x - x0, n = s.plan.views.length, list = decks.get(s.name), tap = e.type === 'pointerup' && Math.abs(dx) < 8 && e.timeStamp - begun < 350, far = Math.abs(dx) > s.w * .2 || Math.abs(vx) > .35;
    const box = s.el.getBoundingClientRect(), step = tap ? (x0 < box.left + box.width * .3 ? -1 : 1) : far ? -Math.sign(dx) : 0;
    if (list && phone.matches) { deckTo(list, Math.max(0, Math.min(n - 1, face + step)), n - 1); setTimeout(() => { list.style.scrollSnapType = ''; }, 600); return; }
    if (tap || Math.abs(dx) >= 6) { s.tour = 0; stations.turn(s, (face + step + n) % n, !tap); wake(); }
  };
  s.el.addEventListener('pointerup', drop); s.el.addEventListener('pointercancel', drop);
}
/** Lets people take hold of a sculpture and look around it. */
function hold(s: Station): void {
  let id = -1, x = 0, y = 0, vx = 0, vy = 0, at = 0;
  s.el.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary || !moving() || s.name === 'stack' || (e.pointerType === 'touch' && s.plan.views.length > 1)) return; id = e.pointerId; x = e.clientX; y = e.clientY; vx = vy = 0; at = e.timeStamp; s.held = true; s.tour = 0; s.el.setPointerCapture(id); s.el.classList.add('held'); });
  s.el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.pointerType === 'touch' ? 0 : e.clientY - y, dt = Math.max(1, e.timeStamp - at); x = e.clientX; y = e.clientY; at = e.timeStamp; vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4; stations!.drag(s, dx, dy); });
  const drop = (e: PointerEvent): void => { if (e.pointerId !== id) return; id = -1; s.held = false; s.el.classList.remove('held'); const rest = e.timeStamp - at > 80; stations!.release(s, rest ? 0 : vx, rest ? 0 : vy); settle(); };
  s.el.addEventListener('pointerup', drop); s.el.addEventListener('pointercancel', drop); s.el.addEventListener('dragstart', e => e.preventDefault());
}
/** The word in the offline demo lines up only when every payment has been sent. */
function settle(): void { const s = stations?.find('sync'); if (!s) return; const off = queue.online ? 0 : 1, n = Math.min(6, queue.waiting); stations!.aim(s, off || n ? join(about(1, 0, 0, off * .2 + n * .02), about(0, 1, 0, -off * .5 - n * .07)) : still, !off); wake(); }

if ($('#pay')) mountDemo(queue);
queue.addEventListener('change', settle);
const tabs = $$<HTMLButtonElement>('[data-code]');
const pick = (name: string): void => tabs.forEach(t => { const on = t.dataset.code === name; t.setAttribute('aria-pressed', String(on)); $(`#code-${t.dataset.code}`)!.hidden = !on; });
tabs.forEach(t => t.addEventListener('click', () => pick(t.dataset.code!))); if (tabs[0]) pick('kotlin');

const motion = $<HTMLButtonElement>('#motion')!, label = motion.querySelector('span')!;
const say = (): void => { label.textContent = moving() ? 'Stop motion' : 'Start motion'; motion.querySelector('path')!.setAttribute('d', moving() ? 'M8 5v14M16 5v14' : 'M7 4.5v15l12-7.5z'); };
const setMotion = (on: boolean): void => { root.classList.toggle('moving', on); root.classList.toggle('calm', !on); say(); wake(); };
motion.hidden = false; say();
motion.addEventListener('click', () => { const on = !moving(); try { localStorage.setItem('motion', on ? 'on' : 'still'); } catch { /* The choice lasts for this visit. */ } setMotion(on); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => setMotion(!e.matches));

let size = [innerWidth, innerHeight];
addEventListener('scroll', wake, { passive: true });
// A phone's address bar changes the height as you scroll. That is not a new layout.
addEventListener('resize', () => { const [w, h] = size; if (innerWidth === w && Math.abs(innerHeight - h) < 130 && matchMedia('(pointer: coarse)').matches) { wake(); return; } size = [innerWidth, innerHeight]; if (stations) { stations.reach = phone.matches ? 2 : 1; stations.resize(); } wake(); });
document.addEventListener('visibilitychange', wake);
addEventListener('hashchange', redirect);
// Leaning the phone leans the view. The resting angle follows slowly, so any grip works.
let rest: [number, number] | undefined;
addEventListener('deviceorientation', e => {
  if (!stations || e.beta === null || e.gamma === null || !phone.matches) return; if (!rest) { rest = [e.gamma, e.beta]; root.classList.add('tilts'); }
  const near = (v: number): number => Math.max(-1, Math.min(1, v / 16)); rest = [rest[0] + (e.gamma - rest[0]) * .012, rest[1] + (e.beta - rest[1]) * .012];
  stations.pointer = [near(e.gamma - rest[0]), near(e.beta - rest[1])];
});
addEventListener('pointermove', e => { if (stations && e.pointerType === 'mouse') stations.pointer = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });

redirect(); wake();
async function start(): Promise<void> {
  try {
    const photo = $<HTMLImageElement>('.poster img');
    const [{ Space }, { Stations }] = await Promise.all([import('../space/space'), import('./stations'), document.fonts.load('800 40px "Mona Sans"'), photo?.decode()]);
    // Set up in short steps, so taps and scrolling get through in between.
    const pause = (): Promise<void> => new Promise(done => setTimeout(done)); await pause();
    const canvas = $<HTMLCanvasElement>('#space')!, space = new Space(canvas); await pause(); const ready = new Stations(space, $$('.stage')), first = ready.list.find(s => s.el.offsetWidth && s.el.getBoundingClientRect().top < innerHeight && s.el.getBoundingClientRect().bottom > 0);
    if (first) while (!first.plates[0]) { ready.build(first, 0, false); await pause(); }
    stations = ready; window.__space = { get frames() { return space.frames; }, stations };
    stations.reach = phone.matches ? 2 : 1; if (phone.matches) stations.list.forEach(s => { if (s.name !== 'hero') s.tour = 0; });
    stations.list.forEach(s => { hold(s); if (s.plan.views.length > 1 && s.name !== 'stack') swipe(s); }); for (const [name, list] of [['work', '#work .index'], ['record', '#experience .index']]) { const el = $(list); if (el) deck(name, el); } connect('hero', $$('#start .index li'), 1); connect('work', $$('#work .index li'), 0); connect('record', $$('#experience .index li'), 0);
    canvas.addEventListener('webglcontextlost', () => { stations = undefined; root.classList.remove('drawn'); root.classList.add('flat'); });
    draw(0, !moving()); root.classList.add('drawn'); settle();
  } catch (e) { console.info('Showing the flat version.', e); root.classList.add('flat'); }
}
void start();
