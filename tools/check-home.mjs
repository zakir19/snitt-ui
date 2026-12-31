#!/usr/bin/env node
/**
 * Uses the home page the way people do, and stops when something is not as it should be.
 *
 *   node tools/check-home.mjs [http://localhost:4880/] [only part of a name]
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { oneAtATime, stepBack } from './lib/gentle.mjs';

stepBack();
await oneAtATime();

const inPieces = createRequire(new URL('../packages/pieces/package.json', import.meta.url));
const { chromium } = inPieces('playwright');
const axe = readFileSync(inPieces.resolve('axe-core/axe.min.js'), 'utf8');
const [home = 'http://localhost:4880/', only = ''] = process.argv.slice(2);

const must = (truth, words) => {
  if (!truth) throw new Error(words);
};
/** Open, and interactive: the picker only knows its colour once React runs. */
const open = async (page, brand) => {
  if (brand) await page.addInitScript((colour) => localStorage.setItem('snitt-dials', JSON.stringify({ brand: colour })), brand);
  await page.goto(home);
  await page.waitForFunction(() => Object.keys(document.querySelector('.hm-desk') ?? {}).some((key) => key.startsWith('__react')), null, { timeout: 30_000 });
};
/** All the way down, so that everything that waits for a visitor is there. */
const walk = (page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
  });
const show = (page, selector) => page.evaluate((what) => document.querySelector(what).scrollIntoView({ block: 'center', behavior: 'instant' }), selector);
const colourOf = (page, selector) => page.evaluate((what) => getComputedStyle(document.querySelector(what)).backgroundColor, selector);
const violations = async (page) => {
  await walk(page);
  // The screens in the window are pages of their own and are checked as such.
  await page.evaluate(() => document.querySelectorAll('iframe').forEach((frame) => frame.remove()));
  await page.evaluate(axe);
  return page.evaluate(async () => {
    const { violations: found } = await window.axe.run(document, { resultTypes: ['violations'], runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return found.map(({ id, nodes }) => `${id} at ${nodes[0].target.join(' ')}`);
  });
};

const calm = { reducedMotion: 'reduce' };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...calm };

const checks = {
  'takes the colour somebody picks, and keeps it on the next page': async (page) => {
    await open(page);
    // In the window it is only the shop that changes.
    const [shop, page0] = [await colourOf(page, '[data-order]'), await colourOf(page, '.hm-sample button')];
    await page.getByRole('radio', { name: 'Ember' }).click({ force: true });
    must((await colourOf(page, '[data-order]')) !== shop, 'The shop kept its old colour');
    must((await colourOf(page, '.hm-sample button')) === page0, 'The colour of the shop leaked into the page');
    // Further down it is the theme of the whole site.
    await page.getByRole('radio', { name: 'Hot pink' }).click({ force: true });
    await page.waitForTimeout(300);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Themes' }).click();
    await page.waitForURL('**/themes');
    must((await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary'))).trim() !== 'oklch(0.5 0.2 262)', 'The next page has forgotten the colour');
  },
  'has a block whose parts work together': {
    options: calm,
    run: async (page) => {
      await open(page);
      const names = () => page.locator('.hm-desk .hm-row:not([data-ghost]) .truncate.font-medium').allInnerTexts();
      const first = await names();
      await page.getByRole('button', { name: 'Place order' }).click();
      const second = await names();
      must(second.length === first.length + 1 && second[0] !== first[0], 'The order did not land on top of the list');
      await page.getByRole('button', { name: 'Pack order 1042' }).click();
      await page.waitForFunction(() => !document.querySelector('[data-pack="1042"]'));
      await page.locator('.hm-tool-mode').getByText('Dark', { exact: true }).first().click();
      must(await page.evaluate(() => document.querySelector('.hm-window').classList.contains('dark')), 'It did not turn dark');
    },
  },
  'shows itself, and lets go at the first touch': async (page) => {
    await open(page);
    await show(page, '.hm-desk');
    const isThere = () => page.evaluate(() => document.querySelector('.hm-hand').style.visibility === 'visible');
    await page.waitForFunction(() => document.querySelector('.hm-hand').style.visibility === 'visible', null, { timeout: 8000 });
    await page.getByRole('heading', { name: 'Ready to pack' }).click();
    await page.waitForFunction(() => document.querySelector('.hm-hand').style.visibility === 'hidden', null, { timeout: 3000 });
    const orders = await page.locator('.hm-desk .hm-row').count();
    await page.waitForTimeout(2500);
    must(!(await isThere()) && (await page.locator('.hm-desk .hm-row').count()) === orders, 'It went on by itself');
  },
  'holds still for people who ask for it': {
    options: calm,
    run: async (page) => {
      await open(page);
      await show(page, '.hm-stage');
      const chosen = () => page.evaluate(() => document.querySelector('.hm-act[data-on] [data-checked]')?.textContent);
      const before = await chosen();
      await page.waitForTimeout(2400);
      must((await chosen()) === before, 'The stage plays by itself');
      must(await page.evaluate(() => document.querySelector('.hm-hand').style.visibility !== 'visible'), 'The hand is there');
    },
  },
  'has a stage somebody can take over': {
    options: calm,
    run: async (page) => {
      await open(page);
      await show(page, '.hm-stage');
      await page.getByRole('button', { name: /^The others make room/ }).click();
      await page.getByRole('button', { name: 'Remove Aksel Berg' }).click();
      await page.waitForFunction(() => !document.querySelector('.hm-act[data-on] [aria-label="Remove Aksel Berg"]'));
      must(await page.evaluate(() => [...document.querySelectorAll('.hm-act')].filter((act) => act.inert).length === 2), 'The acts nobody sees can still be reached');
    },
  },
  'plays its film to whoever gets there, and stops when they leave': async (page) => {
    await open(page);
    await show(page, '.hm-film-screen');
    const film = () => page.evaluate(() => (({ currentTime, paused, muted }) => ({ currentTime, paused, muted }))(document.querySelector('.hm-film video')));
    await page.waitForFunction(() => document.querySelector('.hm-film video').currentTime > 1.7, null, { timeout: 15_000 });
    must((await film()).muted, 'It makes a sound nobody asked for');
    await page.getByRole('button', { name: /^An agent/ }).click();
    await page.waitForFunction(() => document.querySelector('.hm-film-part[aria-current]').textContent.startsWith('An agent'));
    must((await film()).currentTime > 23, 'A part does not take you there');
    await page.getByRole('button', { name: 'Watch with sound' }).click();
    await page.waitForFunction(() => document.querySelector('.hm-film-part[aria-current]').textContent.startsWith('One block'));
    must(!(await film()).muted, 'There is no sound');
    await show(page, '.hm-engine');
    await page.waitForFunction(() => document.querySelector('.hm-film video').paused);
    // From the top it starts with sound, at the beginning.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.getByRole('link', { name: /^Watch the film/ }).click();
    await page.waitForFunction(() => !document.querySelector('.hm-film video').paused && document.querySelector('.hm-film-screen').getBoundingClientRect().top < innerHeight / 2);
    must((await film()).currentTime < 8 && !(await film()).muted, 'The link in the hero does not start it');
  },
  'leaves its film still for people who ask for it': {
    options: calm,
    run: async (page) => {
      await open(page);
      await show(page, '.hm-film-screen');
      await page.waitForTimeout(1200);
      const isPaused = () => page.evaluate(() => document.querySelector('.hm-film video').paused);
      must(await isPaused(), 'It plays by itself');
      await page.getByRole('group', { name: 'The film' }).getByRole('button', { name: 'Play', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('.hm-film video').currentTime > 0.2, null, { timeout: 15_000 });
    },
  },
  'fetches what is heavy only on the way there': async (page) => {
    const got = [];
    page.on('request', (request) => got.push(new URL(request.url()).pathname));
    await open(page);
    await page.waitForTimeout(900);
    const heavy = /recharts|react-table|react-aria|demo-(grid|chart|dates|agent|form)|hawk-murmuration|\/preview\/|\.mp4$/;
    must(!got.some((path) => heavy.test(path)), `Fetched before anybody scrolled: ${got.find((path) => heavy.test(path))}`);
    await walk(page);
    await page.waitForFunction(() => document.querySelectorAll('.hm-tile [data-arrived]').length === 5, null, { timeout: 20_000 });
    await page.waitForFunction(() => document.querySelector('.hm-browser iframe')?.contentDocument?.querySelector('h1, h2'), null, { timeout: 20_000 });
  },
  'proves the contrast of colours that are hard': {
    options: calm,
    run: async (page) => {
      await open(page);
      for (const name of ['Lemon', 'Mint', 'Pale rose', 'Hot pink', 'Midnight', 'Black']) {
        await page.getByRole('radio', { name, exact: true }).check({ force: true });
        const failing = await page.locator('.hm-ratios tbody td:not(:nth-child(2)):not([data-pass])').count();
        must(!failing, `${name} fails ${failing} pairs`);
      }
      await page.getByRole('button', { name: 'Reset' }).click();
      must(!(await page.evaluate(() => localStorage.getItem('snitt-dials'))), 'Reset did not bring the first colour back');
    },
  },
  'has a style for every class': {
    options: calm,
    run: async (page) => {
      await open(page);
      await walk(page);
      const bare = await page.evaluate(() => {
        const css = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText)).join('\n');
        // Pieces, which start with sp-, bring their own styles.
        const names = new Set([...document.querySelectorAll('.hm [class]')].flatMap((element) => [...element.classList]));
        return [...names].filter((name) => !css.includes(`.${CSS.escape(name)}`) && !/^(lucide|recharts|react-aria|sp-|group\/|[xy]Axis$)/.test(name));
      });
      must(!bare.length, `Add their components to home/tailwind.css: ${bare.slice(0, 6).join(', ')}`);
    },
  },
  'says only what can be counted': async (page) => {
    await open(page);
    const { said, names, twice } = await page.evaluate(() => {
      const links = [...document.querySelectorAll('.hm-index dl a')].map((link) => link.getAttribute('href'));
      return { said: Number(document.querySelector('.hm-index h3').textContent.replace(/\D/g, '')), names: links.length, twice: links.length - new Set(links).size };
    });
    must(said === names && !twice, `It says ${said} and lists ${names}`);
  },
  'has no link that leads nowhere': async (page) => {
    await open(page);
    const links = await page.evaluate(() => [...new Set([...document.querySelectorAll('.hm a[href^="/"]')].map((link) => link.getAttribute('href').split('#')[0]))]);
    const lost = [];
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        while (links.length) {
          const link = links.pop();
          const answer = await page.request.get(new URL(link, home).href);
          if (!answer.ok() || (await answer.text()).includes('This page does not exist')) lost.push(link);
        }
      }),
    );
    must(!lost.length, `Not there: ${lost.join(', ')}`);
  },
  'can be walked with the keyboard': {
    options: calm,
    run: async (page) => {
      await open(page);
      let last = '';
      for (let step = 0; step < 70; step++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(step ? 25 : 300);
        const place = await page.evaluate(() => {
          const element = document.activeElement;
          const box = (element.closest('label') ?? element).getBoundingClientRect();
          return { name: (element.getAttribute('aria-label') ?? element.textContent).trim().slice(0, 40), isSeen: box.width > 0 && box.bottom > 0 && box.top < innerHeight, isBody: element === document.body };
        });
        must(!place.isBody, `The walk ended early, after ${last}`);
        must(place.isSeen, `Focus is out of sight on “${place.name}”, after “${last}”`);
        last = place.name;
      }
    },
  },
  'knows whether it lies on night or day': async (page) => {
    await open(page);
    const wrong = [];
    for (const [where, tone] of [['.hm-head', 'dark'], ['.hm-film-wide', 'light'], ['.hm-stage', 'light'], ['.hm-engine', 'dark'], ['.hm-pair', 'light'], ['.hm-browser', 'dark'], ['.hm-table', 'light'], ['.hm-end', 'dark']]) {
      await page.evaluate((what) => scrollTo({ top: document.querySelector(what).getBoundingClientRect().top + scrollY - 20, behavior: 'instant' }), where);
      await page.waitForTimeout(150);
      if ((await page.locator('.hm-top').getAttribute('data-bar')) !== tone) wrong.push(where);
    }
    must(!wrong.length, `The bar has the wrong tone over ${wrong.join(', ')}`);
  },
  'has a menu on a phone': {
    options: phone,
    run: async (page) => {
      await open(page);
      await page.getByRole('button', { name: 'Menu' }).tap();
      await page.locator('#hm-menu').getByRole('link', { name: 'Pieces' }).tap();
      await page.waitForURL('**/pieces');
    },
  },
  'fits every screen': {
    options: calm,
    run: async (page) => {
      await open(page);
      await walk(page);
      for (const width of [320, 390, 700, 820, 1024, 1280, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(250);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        must(over <= 0, `At ${width} it is ${over} pixels too wide`);
      }
    },
  },
  'has nothing axe complains about': { options: calm, run: async (page) => { await open(page); const found = await violations(page); must(!found.length, found.join('; ')); } },
  'has nothing axe complains about in yellow': { options: calm, run: async (page) => { await open(page, '#facc15'); const found = await violations(page); must(!found.length, found.join('; ')); } },
  'has nothing axe complains about on a phone': { options: phone, run: async (page) => { await open(page); const found = await violations(page); must(!found.length, found.join('; ')); } },
  'is not worked out anew for every small change': async (page) => {
    await open(page);
    const cost = await page.evaluate(() => {
      const [text, probe] = [document.querySelector('.hm-small'), document.querySelector('.hm-top')];
      const times = Array.from({ length: 9 }, (_, index) => {
        const from = performance.now();
        text.textContent = `Free ${index}`;
        probe.getBoundingClientRect();
        return performance.now() - from;
      });
      return times.toSorted((a, b) => a - b)[4];
    });
    // It was 22 with one careless :has() in our styles, and is under 5 without. See the rule has-any in tools/lint.mjs.
    must(cost < 10, `Changing one text takes ${cost.toFixed(1)} ms`);
  },
  'can be read without scripts': {
    options: { javaScriptEnabled: false },
    run: async (page) => {
      await page.goto(home);
      const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
      for (const words of ['cut from one block', 'npm i @snitt-ui/react', 'Maja Lindqvist', 'Forty seconds, cut from one block', 'It moves because you did', 'Lin wool base layer', 'June 2026', 'Data grid', 'Focus ring', 'npx @snitt-ui/cli upgrade', 'npx @snitt-ui/cli status', 'Hawk murmuration', 'Safari and Firefox', 'There isn’t one', 'What does it cost?', 'Make it once']) {
        must(text.includes(words), `“${words}” is not on the page`);
      }
    },
  },
};

let failed = 0;
const browser = await chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const waiting = Object.entries(checks).filter(([name]) => name.includes(only));
const work = async () => {
  while (waiting.length) {
    const [name, check] = waiting.shift();
    const { options, run } = typeof check === 'function' ? { run: check } : check;
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => message.type() === 'error' && !/WebGL|Failed to load resource/.test(message.text()) && problems.push(message.text().slice(0, 300)));
    const start = performance.now();
    try {
      await run(page);
      must(!problems.length, `The console complains: ${problems[0]}`);
      console.log(`ok    ${name} (${((performance.now() - start) / 1000).toFixed(1)} s)`);
    } catch (error) {
      failed += 1;
      console.log(`WRONG ${name}: ${error.message.split('\n')[0]}`);
    }
    await context.close();
  }
};
// Two at a time, which is what a small laptop has room for.
await Promise.all([work(), work()]);
await browser.close();
process.exitCode = failed ? 1 : 0;
