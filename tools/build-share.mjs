#!/usr/bin/env node
/**
 * Takes the picture people see when somebody shares the site, and the one in the
 * README. Run it after a change to the top of the home page, with the docs server running.
 *
 *   node tools/build-share.mjs [http://localhost:4880]
 */
import { statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { oneAtATime, stepBack } from './lib/gentle.mjs';

stepBack();
await oneAtATime();

const { chromium } = createRequire(new URL('../packages/pieces/package.json', import.meta.url))('playwright');
const home = process.argv[2] ?? 'http://localhost:4880';
const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const browser = await chromium.launch({ args: ['--disable-gpu'] });

async function take(path, { width, height, quality, css = '', scale = 1 }) {
  // Nothing on its way: the parts lie together and the hand stays away.
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: scale });
  await page.goto(`${home}/`);
  await page.evaluate(() => document.fonts.ready);
  if (css) await page.addStyleTag({ content: css });
  await page.waitForTimeout(600);
  await page.screenshot({ path: at(path), type: 'jpeg', quality });
  await page.close();
  console.log(`${path}: ${(statSync(at(path)).size / 1024).toFixed(0)} kB`);
}

await take('apps/docs/app/home/share.jpg', {
  width: 1200,
  height: 630,
  quality: 86,
  // It is seen small, so there is only the promise and what it is about.
  css: '.hm-top, .hm-start, .hm-small, .hm-news { display: none !important } .hm-hero { padding-top: 3.5rem } .hm-head { grid-template-columns: 1fr 22rem; padding-top: 0; border: 0 } .hm-head h1 { font-size: 4.25rem; line-height: 1.1 } .hm-view { margin-top: 3.5rem }',
});
await take('docs/home.jpg', { width: 1440, height: 1010, quality: 84 });
await browser.close();
