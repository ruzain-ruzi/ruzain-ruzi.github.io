import { test, expect } from '@playwright/test';

// The sculpture. Needs a GPU, so these run one at a time.
test.describe.configure({ mode: 'serial' });
test.use({ trace: 'off', launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } });
const open = async (page, tour = false) => { await page.goto('/'); await page.waitForFunction(() => window.__space?.frames > 0, null, { timeout: 20000 }); if (!tour) await page.evaluate(() => window.__space.stations.list.forEach(s => { s.tour = 0; })); };
const face = (page, name) => page.evaluate(n => window.__space.stations.find(n).face, name);
// 1 when the named station is seen exactly head on.
const settled = (page, name) => page.evaluate(n => { const s = window.__space.stations.find(n); return Math.min(1, ...s.view.map((v, i) => 1 - Math.abs(Math.abs(v) - Math.abs(s.to[i])))) > .9999; }, name);

test('each skill turns the sculpture to its own side and back', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); await open(page);
  for (const [i, name] of ['Languages', 'Apps', 'Architecture and data', 'Payments and hardware', 'Delivery'].entries()) {
    const button = page.locator('#start').getByRole('button', { name }); await button.focus(); await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#start [aria-pressed=true]')).toHaveCount(1); expect(await face(page, 'hero')).toBe(i + 1);
  }
  await page.keyboard.press('Enter'); expect(await face(page, 'hero')).toBe(0); await expect.poll(() => settled(page, 'hero')).toBe(true); expect(errors).toEqual([]);
});
test('the opening tour shows every skill once, then rests on the name', async ({ page }) => {
  await open(page, true); const seen = new Set(); await expect.poll(async () => { seen.add(await face(page, 'hero')); return seen.size; }, { timeout: 32000, intervals: [400] }).toBe(6);
  await expect.poll(() => page.evaluate(() => { const s = window.__space.stations.find('hero'); return s.tour + s.face; }), { timeout: 12000 }).toBe(0);
});
test('dragging turns the sculpture and it settles on a side that reads', async ({ page }) => {
  await open(page); await page.mouse.move(760, 300); await page.mouse.down(); await page.mouse.move(400, 310, { steps: 14 }); expect(await settled(page, 'hero')).toBe(false); await page.mouse.up();
  expect(await face(page, 'hero')).toBe(1); await expect.poll(() => settled(page, 'hero')).toBe(true);
});
test('projects, results and the any-stack banner turn too', async ({ page }) => {
  await open(page); const to = id => page.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id);
  await to('work'); for (const [i, name] of ['OneDi Transit Ecosystem', 'OneDi Smart POS Suite', 'OneDi Media & PIS', 'Chandini Automobiles DSR'].entries()) { await page.getByRole('link', { name }).hover(); await expect.poll(() => face(page, 'work'), { message: name }).toBe(i); }
  await expect(page.locator('.bar nav [aria-current]')).toHaveText('Work');
  await to('experience'); await page.locator('#experience .index li').nth(2).hover(); await expect.poll(() => face(page, 'record')).toBe(2);
  const side = () => page.locator('[data-space=stack]').getAttribute('data-face'), place = y => page.evaluate(v => { const r = document.querySelector('[data-space=stack]').getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight * v, behavior: 'instant' }); }, y);
  await place(.7); await expect.poll(side).toBe('0'); await place(.3); await expect.poll(side).toBe('1');
});
test('going offline breaks the word and sending every payment mends it', async ({ page }) => {
  await open(page); const straight = () => page.evaluate(() => Math.abs(window.__space.stations.find('sync').view[3]) > .9999);
  const signal = page.getByRole('switch', { name: 'Connection' }); await signal.uncheck(); await expect(page.locator('html')).toHaveClass(/dark/); await page.getByRole('button', { name: 'Make a payment' }).click();
  await expect(page.locator('#count')).toHaveText('1 payment waiting for a connection.'); await expect.poll(straight).toBe(false);
  await signal.check(); await expect(page.locator('#count')).toHaveText('Every payment has been sent.'); await expect(page.locator('html')).not.toHaveClass(/dark/); await expect.poll(straight).toBe(true);
});
test('stopping motion stops the frames and is remembered', async ({ page }) => {
  await open(page); await page.getByRole('button', { name: 'Stop motion' }).click(); await page.waitForTimeout(200); const before = await page.evaluate(() => window.__space.frames); await page.waitForTimeout(500); expect(await page.evaluate(() => window.__space.frames)).toBe(before);
  await page.locator('#start').getByRole('button', { name: 'Apps' }).click(); await expect.poll(() => settled(page, 'hero')).toBe(true); expect(await face(page, 'hero')).toBe(2);
  await page.reload(); await expect(page.locator('html')).toHaveClass(/calm/); await expect(page.getByRole('button', { name: 'Start motion' })).toBeVisible();
});
test('without WebGL the name, the photo and the words stay', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return String(kind).startsWith('webgl') ? null : get.call(this, kind, ...rest); }; });
  await page.goto('/'); await expect(page.locator('html')).toHaveClass(/flat/); for (const part of ['#start .poster img', '#start .lockup', '#contact .lockup']) await expect(page.locator(part)).toHaveCSS('opacity', '1');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const swipe = async (page, selector, dx) => {
    const c = await page.context().newCDPSession(page), box = await page.locator(selector).boundingBox(), y = box.y + Math.min(box.height, 300) / 2, x = dx < 0 ? 320 : 70;
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 10; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 10, y }] }); await page.waitForTimeout(16); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  test('swiping and tapping step through the skills, and the words below follow', async ({ page }) => {
    await open(page); const detail = page.locator('.detail');
    await swipe(page, '#start .stage', -170); await expect.poll(() => face(page, 'hero')).toBe(1); await expect(detail).toHaveText(/^Kotlin, Java/); await expect.poll(() => settled(page, 'hero')).toBe(true);
    await swipe(page, '#start .stage', 170); await expect.poll(() => face(page, 'hero')).toBe(0); await expect(detail).toHaveText(/CI\/CD$/); await expect.poll(() => settled(page, 'hero')).toBe(true);
    await page.touchscreen.tap(300, 200); await expect.poll(() => face(page, 'hero')).toBe(1); await expect.poll(() => settled(page, 'hero')).toBe(true); await page.touchscreen.tap(40, 200); await expect.poll(() => face(page, 'hero')).toBe(0);
    await page.getByRole('button', { name: 'Delivery' }).tap(); await expect.poll(() => face(page, 'hero')).toBe(5); await expect(detail).toHaveText(/^GitHub Actions/);
  });
  test('swiping a card or its drawing turns to the next project', async ({ page }) => {
    await open(page); await page.locator('.bar nav a[href="#work"]').tap(); await page.waitForTimeout(1200); const card = i => page.locator('#work .index li').nth(i);
    await swipe(page, '#work .index', -200); await expect.poll(() => face(page, 'work')).toBe(1); await expect(card(1)).toBeInViewport({ ratio: .95 }); await page.waitForTimeout(700);
    await swipe(page, '#work .stage', -200); await expect.poll(() => face(page, 'work')).toBe(2); await expect(card(2)).toBeInViewport({ ratio: .95 }); await page.waitForTimeout(700);
    await swipe(page, '#work .stage', -200); await expect.poll(() => face(page, 'work')).toBe(3); await expect(card(3)).toBeInViewport({ ratio: .95 });
    await card(3).tap(); await expect(page).toHaveURL(/chandini-dsr/);
  });
  test('tilting the phone leans the view, and stopping motion ignores it', async ({ page }) => {
    await open(page); const tilt = g => page.evaluate(v => { for (let i = 0; i < 3; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 40, gamma: v })); return window.__space.stations.pointer[0]; }, g);
    expect(await tilt(0)).toBe(0); expect(await tilt(10)).toBeGreaterThan(.4); expect(await tilt(-14)).toBeLessThan(-.4); await expect(page.getByText('or tilt your phone')).toBeVisible();
    await page.locator('#motion').tap(); await page.waitForTimeout(200); const before = await page.evaluate(() => window.__space.frames); await tilt(9); await page.waitForTimeout(300); expect(await page.evaluate(() => window.__space.frames)).toBe(before);
  });
});
