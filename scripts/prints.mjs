// Prints assets/social-preview.png from the live first screen. Run after a visual change: npm run build && npm run prints
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
const port = 4391, server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(ready => server.stdout.once('data', ready));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' }); await page.goto(`http://127.0.0.1:${port}/`); await page.waitForSelector('html.drawn');
  await page.addStyleTag({ content: '.bar,.now,.skills{display:none!important}.hero{min-height:0!important;height:630px!important;padding-top:20px!important;padding-bottom:0!important;grid-template-columns:1fr 540px 1fr!important;grid-template-rows:minmax(0,1fr) auto auto minmax(0,.5fr)!important}.who{font-size:21px!important}' });
  await page.evaluate(() => dispatchEvent(new Event('resize'))); await page.waitForTimeout(600); await page.screenshot({ path: 'assets/social-preview.png' });
} finally { await browser.close(); server.kill(); }
console.log('Printed the social preview.');
