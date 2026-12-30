import { test, expect } from '@playwright/test';

// The dot field. Needs a GPU, so these run one at a time.
test.describe.configure({ mode: 'serial' });
test.use({ trace: 'off', launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } });
const open = async page => { await page.goto('/'); await page.waitForFunction(() => window.__field?.frames > 0, null, { timeout: 20000 }); };
const shape = page => page.evaluate(() => window.__field.name);

test('skills reshape the portrait and scrolling moves it through the work', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text())); await open(page); expect(await shape(page)).toBe('portrait');
  const pay = page.getByRole('button', { name: 'Payments' }); await pay.hover(); await expect.poll(() => shape(page)).toBe('terminal'); await page.mouse.move(700, 300); await expect.poll(() => shape(page)).toBe('portrait');
  await pay.focus(); await page.keyboard.press('Enter'); await expect(pay).toHaveAttribute('aria-pressed', 'true'); await expect.poll(() => shape(page)).toBe('terminal');
  await expect(page.locator('html')).toHaveClass(/dots/); await pay.click();
  await page.evaluate(() => document.getElementById('work').scrollIntoView({ behavior: 'instant' }));
  for (const [name, form] of [['OneDi Smart POS Suite', 'receipt'], ['OneDi Media & PIS', 'board'], ['Chandini Automobiles DSR', 'terrain'], ['OneDi Transit Ecosystem', 'validator']]) {
    const row = page.getByRole('button', { name }); await row.click(); await expect(row).toHaveAttribute('aria-expanded', 'true'); await expect(page.locator('.projects [aria-expanded=true]')).toHaveCount(1); await expect.poll(() => shape(page), { message: name }).toBe(form);
  }
  await expect(page.locator('.bar nav [aria-current]')).toHaveText('Work'); await page.mouse.move(700, 8);
  for (const [id, name] of [['offline', 'link'], ['skills', 'none'], ['experience', 'figure:10+'], ['contact', 'portrait']]) { await page.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: 'instant', block: 'center' }), id); await expect.poll(() => shape(page), { message: id }).toBe(name); }
  await expect(page.locator('#contact .face img')).toHaveCSS('opacity', '1'); expect(errors).toEqual([]);
});
test('going offline turns the page dark and reconnecting sends the queue', async ({ page }) => {
  await open(page); await page.getByRole('switch', { name: 'Connection' }).uncheck(); await expect(page.locator('html')).toHaveClass(/dark/); await page.getByRole('button', { name: 'Make a payment' }).click();
  await expect(page.locator('#count')).toHaveText('1 payment waiting for a connection.'); await page.getByRole('switch', { name: 'Connection' }).check(); await expect(page.locator('#count')).toHaveText('Every payment has been sent.'); await expect(page.locator('html')).not.toHaveClass(/dark/);
});
test('stopping motion stops the frames and is remembered', async ({ page }) => {
  await open(page); await page.getByRole('button', { name: 'Stop motion' }).click(); await page.waitForTimeout(200); const before = await page.evaluate(() => window.__field.frames); await page.waitForTimeout(500); expect(await page.evaluate(() => window.__field.frames)).toBe(before);
  await page.reload(); await expect(page.locator('html')).toHaveClass(/calm/); await expect(page.getByRole('button', { name: 'Start motion' })).toBeVisible();
});
test('without WebGL the photo and the words stay', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return String(kind).startsWith('webgl') ? null : get.call(this, kind, ...rest); }; });
  await page.goto('/'); await expect(page.locator('html')).toHaveClass(/flat/); await expect(page.locator('#start .face img')).toHaveCSS('opacity', '1');
});
