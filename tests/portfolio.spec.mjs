import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// Pages, content and layout with motion off.
test.use({ contextOptions: { reducedMotion: 'reduce' } });
const pages = ['/', '/404.html', '/work/onedi-transit.html', '/work/onedi-smart-pos.html', '/work/onedi-media.html', '/work/chandini-dsr.html'];

test('the first screen says who, what and which skills', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1280, 680]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); await page.evaluate(() => document.fonts.ready);
    for (const text of ['Software developer', 'open to any stack', 'Languages', 'Kotlin, Java', 'Delivery', 'JUnit']) { const box = await page.locator('.hero').getByText(text).first().boundingBox(); expect(box.y + box.height, `${text} at ${width}x${height}`).toBeLessThanOrEqual(height); }
    for (const target of [page.locator('h1'), page.getByRole('link', { name: 'Get my resume' })]) await expect(target).toBeInViewport({ ratio: 1 });
  }
});
test('the first phone screen has the name, photo, skills, resume and menu', async ({ page }) => {
  for (const [width, height] of [[360, 640], [360, 740], [390, 844], [412, 915], [430, 932]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); await page.evaluate(() => document.fonts.ready); const at = `${width}x${height}`, menu = await page.locator('.bar nav').boundingBox();
    expect(menu.y + menu.height, at).toBeLessThanOrEqual(height); expect(menu.y, at).toBeGreaterThan(height * .8);
    for (const part of [page.locator('h1'), page.locator('.lockup p'), page.locator('.hero .poster img'), page.locator('.detail'), page.locator('.bar .resume'), ...await page.locator('.five button').all()]) { await expect(part, at).toBeVisible(); const box = await part.boundingBox(); expect(box.y + box.height, at).toBeLessThanOrEqual(menu.y); }
    expect((await page.locator('.hero .poster img').boundingBox()).height, at).toBeGreaterThan(height * .22);
    for (const target of await page.locator('.five button, .bar nav a').all()) expect((await target.boundingBox()).height, at).toBeGreaterThanOrEqual(44);
    // Enlarged touch areas must not cover the control next to them.
    for (const control of ['.bar .resume', '#motion', ...[1, 2, 3, 4].map(i => `.bar nav a:nth-child(${i})`), ...[1, 2, 3, 4, 5].map(i => `.five li:nth-child(${i}) button`)]) expect(await page.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return [.1, .5, .9].every(k => e.contains(document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2))); }, control), `${control} at ${at}`).toBe(true);
  }
});
test('payments made offline survive a reload and send when the connection returns', async ({ page }) => {
  await page.goto('/'); await page.getByRole('switch', { name: 'Connection' }).uncheck(); for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Make a payment' }).click();
  await expect(page.locator('#count')).toHaveText('3 payments waiting for a connection.');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ruzain.payments')).payments.filter(t => !t.sent).length)).toBe(3);
  await page.reload(); await expect(page.locator('#payments li')).toHaveCount(3); await expect(page.locator('#count')).toHaveText('Every payment has been sent.');
});
test('all four projects fit one laptop screen', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 }); await page.goto('/#work'); await expect(page.locator('#work .index li')).toHaveCount(4);
  await expect.poll(() => page.locator('#work .index').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight)).toBe(true); await expect(page.locator('#h-work')).toBeInViewport({ ratio: 1 });
});
test('the portrait keeps its own proportions at every size', async ({ page }) => {
  for (const [width, height] of [[320, 700], [390, 844], [768, 1100], [820, 1180], [1024, 768], [1280, 680], [1440, 900], [2560, 1300]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); await page.waitForSelector('html.drawn, html.flat');
    const found = await page.evaluate(() => { const i = document.querySelector('.poster img'), r = i.getBoundingClientRect(), p = window.__space?.stations.list[0].plates[0]?.map(x => x.plate).find(x => x.kind === 'photo'); return { page: r.width / r.height, drawn: p ? p.w / p.h : null, real: i.naturalWidth / i.naturalHeight, low: r.bottom <= document.querySelector('.hero .index').getBoundingClientRect().top + 1 }; });
    for (const shape of [found.page, found.drawn ?? found.real]) expect(shape, `${width}x${height}`).toBeCloseTo(found.real, 2); expect(found.low, `${width}x${height}`).toBe(true);
  }
});
test('damaged storage starts a fresh queue', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ruzain.payments', '{"next":"x","payments":[null]}'));
  const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.goto('/');
  await page.getByRole('button', { name: 'Make a payment' }).click(); await expect(page.locator('#payments li')).toHaveCount(1); expect(errors).toEqual([]);
});
test('the code sample switches language', async ({ page }) => {
  await page.goto('/'); await page.getByText('How I’d write it').click(); await expect(page.locator('#code-kotlin')).toBeVisible();
  await page.getByRole('button', { name: 'Python' }).click(); await expect(page.locator('#code-python')).toBeVisible(); await expect(page.locator('#code-kotlin')).toBeHidden();
});
test('links from the previous site still land in the right place', async ({ page }) => {
  for (const [hash, id] of [['expertise', 'skills'], ['about', 'experience'], ['skill-data', 'skills'], ['recruiter', 'start']]) { await page.goto('about:blank'); await page.goto(`/#${hash}`); await expect(page).toHaveURL(new RegExp(`#${id}$`)); await expect(page.locator(`#${id}`)).toBeInViewport(); }
});
test('regional downloads preserve the original bytes', async ({ page, request }) => {
  await page.goto('/#resumes');
  for (const region of ['India', 'GCC', 'Europe']) {
    const name = `Resume_Ruzain_Android_${region}.pdf`;
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: new RegExp(`^${region} .*PDF resume`) }).click()]); expect(download.suggestedFilename()).toBe(name);
    const hash = data => createHash('sha256').update(data).digest('hex'), response = await request.get(`/resumes/${name}`); expect(hash(await response.body())).toBe(hash(await readFile(`resumes/${name}`)));
  }
});
test('without JavaScript the whole story and the downloads are readable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' }), page = await context.newPage(); await page.goto(baseURL + '/');
  for (const id of ['h-start', 'onedi-transit', 'h-experience', 'h-contact']) await expect(page.locator(`#${id}`)).toBeVisible(); await expect(page.locator('#start .poster img')).toBeVisible(); expect(await page.locator('a[download]').count()).toBe(3); await context.close();
});
for (const width of [320, 390, 768, 1024, 1440, 2560]) test(`nothing overflows at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width < 700 ? 844 : 1000 });
  for (const path of pages) { await page.goto(path); await page.evaluate(() => document.fonts.ready); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} overflows`).toBe(true);
    // Cards wait off screen on phones, but each one has to fit once it is swiped in.
    expect(await page.evaluate(() => [...document.querySelectorAll('.four li, .six li')].filter(e => e.offsetWidth > innerWidth || e.scrollWidth > e.offsetWidth + 1).map(e => e.textContent.slice(0, 40))), path).toEqual([]);
    const wide = await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3, [data-line], .files a, .button, .five li, .bar nav, #motion')].filter(e => !(innerWidth < 700 && e.closest('.four, .six')) && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.textContent)); expect(wide, path).toEqual([]); }
});
test('axe finds no accessibility violations on any page', async ({ page }) => {
  const found = []; for (const path of pages) { await page.goto(path); await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' }); found.push(...await page.evaluate(async p => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations.map(v => `${p} ${v.id}: ${v.nodes.map(n => n.target + ' ' + (n.any[0]?.message ?? '')).slice(0, 4).join(' | ')}`), path)); }
  expect(found).toEqual([]);
});
test('axe finds no violations while offline', async ({ page }) => {
  await page.goto('/'); await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  for (const [id, mode] of [['offline', 'dark']]) {
    if (id === 'offline') await page.getByRole('switch', { name: 'Connection' }).uncheck(); await page.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id);
    await expect(page.locator('html')).toHaveClass(new RegExp(mode)); await page.waitForTimeout(100);
    expect(await page.evaluate(async i => (await window.axe.run('#' + i)).violations.map(v => v.id + ': ' + v.nodes[0].target + ' ' + (v.nodes[0].any[0]?.message ?? '')), id)).toEqual([]);
  }
});
