/**
 * Checks and films pieces. One long-lived process with one browser, so that a
 * check takes seconds and the laptop keeps its memory.
 *
 *   pnpm pieces             start it
 *   pnpm piece check text/ink-rise
 *   pnpm piece film text/ink-rise
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { chromium } from 'playwright';
import { createServer as createVite } from 'vite';
import { freeMegabytes, heavy, stepBack, waitForRoom, watchOver } from '../../../tools/lib/gentle.mjs';

stepBack();

const PORT = 4881;
const SITE = 4882;
const root = fileURLToPath(new URL('..', import.meta.url));
const films = resolve(root, '../../.snitt/pieces/films');
mkdirSync(films, { recursive: true });
const here = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
// Read again for every page, so that a change here needs no restart.
const scripts = { get clock() { return here('clock.js'); }, get watch() { return here('watch.js'); } };
const axe = readFileSync(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8');

// --- the site --------------------------------------------------------------

const vite = await createVite({
  root: join(root, 'workbench'),
  configFile: false,
  logLevel: 'error',
  cacheDir: join(root, 'node_modules/.vite/workbench'),
  plugins: [
    react(),
    {
      name: 'server-markup',
      configureServer({ middlewares, ssrLoadModule }) {
        middlewares.use('/__ssr', async (request, response) => {
          const name = new URL(request.url ?? '', 'http://x').searchParams.get('p') ?? '';
          try {
            const { render } = await ssrLoadModule('/ssr.tsx');
            response.setHeader('content-type', 'text/html; charset=utf-8');
            response.end(`<!doctype html><html lang="en"><body>${await render(name)}</body></html>`);
          } catch (error) {
            response.statusCode = 500;
            response.end(String(error?.stack ?? error).slice(0, 1200));
          }
        });
      },
    },
  ],
  server: { host: '127.0.0.1', port: SITE, strictPort: true, hmr: false, watch: null, fs: { allow: [resolve(root, '../..')] } },
  optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
});
await vite.listen();

const seen = new Map();
/** The watcher is off to save memory, so files written since the last request are found here. */
function refresh() {
  const changed = [];
  const look = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) look(path);
      else {
        const { mtimeMs } = statSync(path);
        if (seen.get(path) !== mtimeMs) changed.push({ path: path.replaceAll('\\', '/'), fresh: !seen.has(path) });
        seen.set(path, mtimeMs);
      }
    }
  };
  look(join(root, 'src'));
  if (!changed.length) return;
  // The list of demos is expanded when these two are compiled.
  const files = changed.map(({ path }) => path);
  if (changed.some(({ fresh }) => fresh)) files.push(...['main.tsx', 'ssr.tsx'].map((name) => join(root, 'workbench', name).replaceAll('\\', '/')));
  for (const environment of Object.values(vite.environments)) {
    for (const file of files) for (const module of environment.moduleGraph.getModulesByFile(file) ?? []) environment.moduleGraph.invalidateModule(module);
  }
}

// One job that goes wrong must not take everybody else's with it.
process.on('unhandledRejection', (error) => console.log('A job went wrong:', error));

// --- queue -----------------------------------------------------------------

/** Two at a time is plenty: a check opens up to three pages. */
const AT_ONCE = 2;
/** What a job may need, in megabytes. */
const ROOM = 350;
const waiting = [];
const running = new Set();

function next() {
  while (running.size < AT_ONCE && waiting.length) {
    const job = waiting.shift();
    running.add(job);
    void (async () => {
      const from = performance.now();
      try {
        job.resolve(
          await heavy(async () => {
            await waitForRoom(ROOM, { label: job.label });
            try {
              return await job.run();
            } catch (error) {
              // The browser was closed to save the machine, or it crashed. Once more, with a new one.
              if (!/closed|crashed|disconnected/i.test(String(error))) throw error;
              await waitForRoom(ROOM, { label: job.label });
              return await job.run();
            }
          }),
        );
      } catch (error) {
        job.reject(error);
      } finally {
        running.delete(job);
        console.log(`${new Date().toTimeString().slice(0, 8)} ${job.label} ${((performance.now() - from) / 1000).toFixed(1)}s, ${waiting.length} waiting, ${freeMegabytes()} MB free`);
        next();
      }
    })();
  }
}
const enqueue = (label, run) =>
  new Promise((done, reject) => {
    waiting.push({ label, run, resolve: done, reject });
    next();
  });

let browser;
let pagesOpened = 0;
async function closeBrowser() {
  const old = browser;
  browser = undefined;
  pagesOpened = 0;
  await old?.then((open) => open.close()).catch(() => undefined);
}
async function getBrowser() {
  // A fresh one now and then, because a browser that opened hundreds of pages gets fat.
  if (browser && pagesOpened > 250 && running.size === 1) await closeBrowser();
  // Everything is drawn by the processor. Our films must not depend on a graphics driver, or disturb it.
  browser ??= chromium.launch({ args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=512'] });
  return browser;
}
watchOver({ isBusy: () => running.size > 0, close: closeBrowser, onDanger: closeBrowser });

/** Long messages are cut in the middle: React names the attribute that differs at the very end. */
const brief = (text, most = 900) => (text.length > most ? `${text.slice(0, 240)} … ${text.slice(240 - most)}` : text);

/** Somebody else's half-written file must not cover the pictures of this one. */
const NO_OVERLAY = `customElements.define('vite-error-overlay', class extends HTMLElement {});`;

async function openPage({ name, theme = 'light', dir = 'ltr', width = 480, height, ssr = false, script, reduced = false, forced = false, scale = 1 }) {
  pagesOpened += 1;
  const page = await (await getBrowser()).newPage({
    viewport: { width, height: height ?? 400 },
    deviceScaleFactor: scale,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    forcedColors: forced ? 'active' : 'none',
  });
  page.setDefaultTimeout(8000);
  const logged = new Set();
  page.on('console', (message) => {
    // Notes of the software renderer, not of the piece.
    if ((message.type() === 'error' || message.type() === 'warning') && !/GPU stall|GL Driver Message|Download the React DevTools/.test(message.text())) logged.add(brief(message.text()));
  });
  page.on('pageerror', (error) => logged.add(brief(String(error.stack ?? error))));
  await page.addInitScript(NO_OVERLAY);
  if (script) await page.addInitScript(script);
  const query = new URLSearchParams({ p: name, theme, dir });
  if (ssr) query.set('ssr', '');
  await page.goto(`http://127.0.0.1:${SITE}/?${query}`, { waitUntil: 'load', timeout: 30_000 });
  await page.waitForSelector('#root[data-ready]', { state: 'attached', timeout: 20_000 }).catch(() => {
    throw new Error(`${name} did not start.\n${[...logged].join('\n')}`);
  });
  await page.evaluate(() => document.fonts.ready);
  return { page, logged };
}

// --- films -----------------------------------------------------------------

const TIMES = {
  load: [60, 200, 450, 900, 1800],
  loop: [100, 700, 1400, 2400, 4000],
};
const AFTER = [70, 180, 360, 800];

const FIRST = 'button, a[href], summary, input, select, textarea, [role=button], [role=switch], [role=tab], [role=checkbox], [role=slider], [tabindex="0"]';
/** What a person can reach: not hidden, not switched off. */
const REACHABLE = `#root :is(${FIRST}):not([inert], [inert] *, [tabindex="-1"]):visible`;

/** Presses at one place and moves to another, in as many pulls as there are shares. */
async function pull(page, from, [dx, dy], share, first) {
  const x = from.x + from.width / 2;
  const y = from.y + from.height / 2;
  if (first) {
    await page.mouse.move(x, y);
    await page.mouse.down();
  }
  await page.mouse.move(x + dx * share, y + dy * share, { steps: 6 });
}

/** One step of a film somebody wrote: `click:Undo`, `drag:200,0`, `wait:1200`. */
async function act(page, step, pass) {
  const at = step.indexOf(':');
  const verb = at < 0 ? step : step.slice(0, at);
  const value = at < 0 ? '' : step.slice(at + 1);
  const find = async (name) => {
    const all = !name
      ? page.locator(REACHABLE)
      : name.startsWith('css=')
        ? page.locator(`#root ${name.slice(4)}`)
        : page.locator(REACHABLE).and(page.getByRole('button', { name }).or(page.getByRole('link', { name })).or(page.getByRole('slider', { name })).or(page.getByRole('switch', { name })).or(page.getByRole('checkbox', { name })).or(page.getByRole('radio', { name })).or(page.getByRole('tab', { name })).or(page.getByRole('textbox', { name })).or(page.getByRole('option', { name })).or(page.getByLabel(name)));
    if (!(await all.count())) throw new Error(`The film cannot find “${name || 'a control'}” for the step "${step}".`);
    await all.first().scrollIntoViewIfNeeded();
    return all.first();
  };
  const middle = async (name) => {
    const box = await (await find(name)).boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  if (verb === 'click') await page.mouse.click(...(await middle(value)));
  // What a finger does: no pointer rests on it before or after.
  else if (verb === 'tap') await (await find(value)).evaluate((element) => element.click());
  else if (verb === 'hover') await page.mouse.move(...(await middle(value)), { steps: 5 });
  else if (verb === 'leave') await page.mouse.move(-20, -20);
  else if (verb === 'down') {
    await page.mouse.move(...(await middle(value)));
    await page.mouse.down();
  } else if (verb === 'up') await page.mouse.up();
  else if (verb === 'press') await page.keyboard.press(value);
  else if (verb === 'focus') await (await find(value)).focus();
  else if (verb === 'type') await page.keyboard.type(value);
  else if (verb === 'wait') await pass(Number(value));
  else if (verb === 'move') {
    const [u, v] = value.split(',').map(Number);
    const box = await page.locator('#root').boundingBox();
    await page.mouse.move(box.x + box.width * u, box.y + box.height * v, { steps: 8 });
  } else if (verb === 'drag') {
    // Down, along and let go: `drag:200,0` or `drag:200,0:Volume`. With `pull` it is held.
    const [way, ...name] = value.split(':');
    const grab = page.locator('#root [data-grab]').first();
    const from = await (name.length || !(await grab.count()) ? await find(name.join(':')) : grab).boundingBox();
    await pull(page, from, way.split(',').map(Number), 0.5, true);
    await pass(60);
    await pull(page, from, way.split(',').map(Number), 1);
    await pass(60);
    await page.mouse.up();
  } else if (verb === 'pull') {
    const [way, ...name] = value.split(':');
    const grab = page.locator('#root [data-grab]').first();
    const from = await (name.length || !(await grab.count()) ? await find(name.join(':')) : grab).boundingBox();
    await pull(page, from, way.split(',').map(Number), 1, true);
  } else if (verb === 'scroll') await scrollTo(page, Number(value));
  else throw new Error(`The film does not know the step "${step}". Use click, tap, hover, leave, down, up, drag, pull, move, press, focus, type, scroll or wait.`);
}

const scrollTo = (page, share) =>
  page.evaluate((part) => {
    const scroller = document.querySelector('#root [data-scroller]') ?? document.scrollingElement;
    scroller.scrollTop = (scroller.scrollHeight - scroller.clientHeight) * part;
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * part;
  }, share);

/** Does to a piece what a person would, one part at a time. */
async function play(page, kind, part, times = 1) {
  const stage = page.locator('#root');
  const box = await stage.boundingBox();
  const inside = page.locator(REACHABLE).first();
  const has = (await inside.count()) > 0;
  if (has) await inside.scrollIntoViewIfNeeded();
  const target = has ? inside : page.locator('#root .sp').first();
  const middle = async () => {
    const area = (await target.boundingBox()) ?? box;
    return [area.x + area.width / 2, area.y + area.height / 2];
  };
  if (kind === 'hover' && part === 0) await page.mouse.move(...(await middle()));
  if (kind === 'press' && part > 0 && part < times) await page.mouse.up();
  if (kind === 'press' && part < times) {
    await page.mouse.move(...(await middle()));
    await page.mouse.down();
  }
  // Held until the last picture, so the pressed state can be seen as well.
  if (kind === 'press' && part === Math.max(3, times)) await page.mouse.up();
  if (kind === 'click' && part < times) {
    await page.mouse.move(...(await middle()));
    await page.mouse.down();
    await page.mouse.up();
  }
  if (kind === 'pointer') {
    const spots = [[0.25, 0.35], [0.5, 0.6], [0.75, 0.4], [0.6, 0.75]];
    const [u, v] = spots[part];
    await page.mouse.move(box.x + box.width * u, box.y + box.height * v, { steps: 6 });
  }
  if (kind === 'type' && part < 3) {
    if (part === 0) await target.focus();
    await page.keyboard.type(['Nor', 'dlun', 'd & Co'][part]);
  }
  if (kind === 'drag') {
    const grab = page.locator('#root [data-grab]').first();
    const held = (await grab.count()) ? grab : target;
    const from = await held.boundingBox();
    // How far is written on it, `data-grab="200,0"`, or follows from the way it goes.
    const [dx, dy] = await held.evaluate((element) => {
      const written = (element.dataset.grab ?? '').split(',').map(Number);
      if (written.length === 2 && written.every(Number.isFinite)) return written;
      if (element.matches('[aria-orientation=vertical]') || element.querySelector('[aria-orientation=vertical]')) return [4, 60];
      return [document.documentElement.dir === 'rtl' ? -44 : 44, 8];
    });
    if (part < 3) await pull(page, from, [dx, dy], [0.55, 0.77, 1][part], part === 0);
    if (part === 3) await page.mouse.up();
  }
  if (kind === 'scroll') await scrollTo(page, [0.25, 0.5, 0.75, 1][part]);
}

/** Five moments in light and one in dark. */
async function takeFrames(name, { width = 320, height: tall, dir, compare = false, at, steps: asked, still } = {}) {
  const { page, logged } = await openPage({ name, width, dir, script: scripts.clock, scale: still ? 2 : 1 });
  try {
    const meta = await page.evaluate(async (path) => (await import(path)).meta, `/@fs/${join(root, 'src', `${name}.demo.tsx`).replaceAll('\\', '/')}`);
    const height = tall ?? meta.height ?? 280;
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.clock.settle());
    const frames = [];
    const take = async (label) => frames.push({ label, picture: (await photograph(page)).toString('base64') });
    const pass = (milliseconds) => page.evaluate((time) => window.clock.advance(time), milliseconds);
    const steps = asked?.length ? asked : meta.film;
    if (still) {
      await take(await reachMoment(page, meta, steps, still, pass));
      return { name, meta, height, frames, logged: [...logged] };
    }
    if (steps) {
      // A story of its own: one picture after every step, and more after the last one.
      await pass(1600);
      if (!at) await take('before');
      for (const [index, step] of steps.entries()) {
        await act(page, step, pass);
        await page.evaluate(() => window.clock.settle());
        // What was held down for a while shows best just before it is let go.
        const isHeld = step.startsWith('wait') && steps[index + 1]?.startsWith('up');
        if (isHeld && !at) {
          await take('held');
          continue;
        }
        if (index === steps.length - 1 || at || step.startsWith('wait')) continue;
        await pass(320);
        if (steps.length <= 6) await take(step);
      }
      let now = 0;
      for (const time of at ?? [80, 240, 520]) {
        await pass(time - now);
        now = time;
        await take(at ? `${time} ms` : `${steps.at(-1)} +${time} ms`);
      }
      if (!at) {
        const more = Math.max(400, Math.min(6000, 60 + (await page.evaluate(() => window.clock.left()))));
        await pass(more);
        now += more + (await page.evaluate(() => window.clock.rest(5000)));
        await take(`${steps.at(-1)} +${Math.round(now)} ms`);
      }
    } else if (at) {
      // Moments somebody asked for, counted from the start or from the first action.
      if (!TIMES[meta.play]) {
        await pass(1600);
        for (let part = 0; part < (meta.play === 'type' ? 3 : (meta.times ?? 1)); part += 1) await play(page, meta.play, part, meta.times);
        await page.evaluate(() => window.clock.settle());
      }
      let now = 0;
      for (const time of at) {
        await pass(time - now);
        now = time;
        await take(`${time} ms`);
      }
    } else if (TIMES[meta.play]) {
      let now = 0;
      // An entrance takes as long as it takes. Spread the moments over all of it.
      const long = await page.evaluate(() =>
        Math.max(0, ...document.getAnimations().map((animation) => animation.effect.getComputedTiming()).filter(({ iterations }) => iterations !== Infinity).map(({ endTime }) => Number(endTime))),
      );
      const end = Math.min(9000, long + 60);
      const times = meta.play === 'load' && end > 1900 ? [0.04, 0.2, 0.45, 0.72, 1].map((share) => Math.round(end * share)) : TIMES[meta.play];
      for (const time of times) {
        await pass(time - now);
        now = time;
        await take(`${time} ms`);
      }
    } else {
      await pass(1600);
      await take('before');
      let last = 0;
      for (const [part, time] of AFTER.entries()) {
        await play(page, meta.play, part, meta.times);
        await page.evaluate(() => window.clock.settle());
        let more = ['hover', 'press', 'click', 'drag'].includes(meta.play) ? time - last : 260;
        // The last moment waits for what is still moving, so an ending is never cut off.
        if (part === AFTER.length - 1) more = Math.max(more, Math.min(6000, 60 + (await page.evaluate(() => window.clock.left()))));
        await pass(more);
        last += more;
        if (part === AFTER.length - 1) last += await page.evaluate(() => window.clock.rest(5000));
        await take(['hover', 'press', 'click'].includes(meta.play) ? `${meta.play} +${Math.round(last)} ms` : `${meta.play} ${part + 1}`);
      }
    }
    if (compare) {
      const changes = [0];
      for (const frame of frames.slice(1)) changes.push(await difference(page, frames[0].picture, frame.picture));
      return { name, meta, frames: changes, logged: [...logged] };
    }
    await page.evaluate(() => (document.documentElement.className = 'dark'));
    await page.evaluate(() => window.clock.settle());
    await pass(300);
    await take('dark');
    if (meta.play === 'hover' && !at && !steps) {
      // Leaving is half of a hover, and nobody looks at it unless it is on the sheet.
      await page.mouse.move(-20, -20);
      await page.evaluate(() => window.clock.settle());
      await pass(140);
      await take('leave +140 ms');
    }
    return { name, meta, height, frames, logged: [...logged] };
  } finally {
    await page.close();
  }
}

/**
 * Plays a piece up to the moment that shows it best: the action has mostly
 * happened, and what is held stays held. `after` counts from the last action,
 * or from the start for something that moves by itself. `parts` is how many
 * parts of the play are done. Returns the label of the picture.
 */
async function reachMoment(page, meta, steps, { after, parts }, pass) {
  let wait = after;
  if (steps) {
    await pass(1600);
    for (const [index, step] of steps.entries()) {
      await act(page, step, pass);
      await page.evaluate(() => window.clock.settle());
      if (index < steps.length - 1 && !step.startsWith('wait')) await pass(320);
    }
    wait ??= 520;
  } else if (meta.play === 'load') {
    // An entrance is best when it has arrived.
    wait ??= 2600;
  } else if (meta.play === 'loop') {
    wait ??= 1700;
  } else {
    await pass(1600);
    const usual = { click: meta.times ?? 1, press: meta.times ?? 1, drag: 3, type: 3, pointer: 3, scroll: 2, hover: 1 };
    for (let part = 0; part < (parts ?? usual[meta.play] ?? 1); part += 1) {
      await play(page, meta.play, part, meta.times);
      await page.evaluate(() => window.clock.settle());
      await pass(260);
    }
    wait ??= 420;
  }
  await pass(wait);
  return meta.play;
}

/** One picture of a piece in light mode, twice as sharp as the stage and without a label. */
async function still({ name, width = 400, height, after, parts, steps }) {
  const { frames, logged, height: tall } = await takeFrames(name, { width, height, steps, still: { after, parts } });
  return { picture: frames[0].picture, width, height: tall, problems: logged };
}

async function film({ names, width = 320, dir, file, at, steps }) {
  const rows = [];
  for (const name of names) rows.push(await takeFrames(name, { width, dir, at, steps }).catch((error) => ({ name, frames: [], logged: [error.message] })));
  const columns = Math.max(1, ...rows.map(({ frames }) => frames.length));
  const sheet = await (await getBrowser()).newPage({ viewport: { width: (width + 6) * columns, height: 100 } });
  try {
    await sheet.setContent(
      `<body style="margin:0;background:#777;font:12px sans-serif;color:#fff">${rows
        .map(
          ({ name, meta, frames }) =>
            `<div style="padding:4px 6px 2px"><b>${name}</b> ${meta ? `${meta.play}: ${meta.summary.replaceAll('<', '&lt;')}` : 'did not start'}</div><div style="display:flex;gap:6px">${frames
              .map(({ label, picture }) => `<div><img style="display:block" src="data:image/png;base64,${picture}"><span style="padding:0 4px;color:#ddd">${label}</span></div>`)
              .join('')}</div>`,
        )
        .join('')}</body>`,
    );
    const path = join(films, `${file ?? names.join('+').replaceAll('/', '-').slice(0, 120)}${dir === 'rtl' ? '-rtl' : ''}.png`);
    await sheet.screenshot({ path, fullPage: true });
    return { file: path, problems: Object.fromEntries(rows.filter(({ logged }) => logged.length).map(({ name, logged }) => [name, logged])) };
  } finally {
    await sheet.close();
  }
}

// --- checks ----------------------------------------------------------------

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PAGE_RULES = ['region', 'page-has-heading-one', 'landmark-one-main', 'document-title', 'html-has-lang', 'heading-order'];

const runAxe = (page) =>
  page.evaluate(
    async ({ tags, off }) => {
      // Half way through an entrance the contrast says nothing. Endless movement goes on.
      const ends = document.getAnimations().filter((animation) => animation.playState === 'running' && animation.timeline === document.timeline && animation.effect.getComputedTiming().endTime !== Infinity);
      await Promise.race([Promise.all(ends.map((animation) => animation.finished.catch(() => undefined))), new Promise((resolve) => setTimeout(resolve, 7000))]);
      const { violations } = await window.axe.run('#root', {
        runOnly: { type: 'tag', values: tags },
        rules: Object.fromEntries(off.map((rule) => [rule, { enabled: false }])),
        resultTypes: ['violations'],
      });
      return violations.map(({ id, help, nodes }) => `${id}: ${help}. ${nodes[0]?.target.join(' ')} ${nodes[0]?.failureSummary?.split('\n').slice(1, 2).join(' ').trim()}`);
    },
    { tags: RULES, off: PAGE_RULES },
  );

/** How much of two pictures differs, from 0 to 1. */
async function difference(page, a, b) {
  return page.evaluate(
    async (pictures) => {
      const [first, second] = await Promise.all(
        pictures.map(async (data) => {
          const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
          const canvas = new OffscreenCanvas(image.width, image.height);
          const context = canvas.getContext('2d');
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (first.length !== second.length) return 1;
      let changed = 0;
      for (let index = 0; index < first.length; index += 4) {
        if (Math.abs(first[index] - second[index]) + Math.abs(first[index + 1] - second[index + 1]) + Math.abs(first[index + 2] - second[index + 2]) > 24) changed += 1;
      }
      return changed / (first.length / 4);
    },
    [a, b],
  );
}

const MOVING = ['translate', 'scale', 'rotate', 'transform', 'offsetDistance', 'offsetPath', 'clipPath', 'left', 'right', 'top', 'bottom', 'insetInlineStart', 'insetInlineEnd', 'width', 'height', 'strokeDashoffset', 'backgroundPosition', 'backgroundPositionX', 'backgroundPositionY', 'maskPosition'];

/** Chromium now and then fails to take a picture on a busy machine. That says nothing about the piece, so it gets one more try. */
async function photograph(page) {
  try {
    return await page.screenshot();
  } catch (error) {
    if (!/Unable to capture screenshot/.test(error.message)) throw error;
    return page.screenshot();
  }
}

async function check(name) {
  const problems = [];
  const say = (rule, text) => problems.push(`[${rule}] ${text}`);
  const shot = async (page) => (await photograph(page)).toString('base64');
  /** Opens a page, always closes it, and turns a crash into a problem. */
  const on = async (options, job) => {
    let page;
    const logged = new Set();
    try {
      const opened = await openPage({ name, ...options });
      page = opened.page;
      await job(page, opened.logged);
    } catch (error) {
      say('broken', `${error.message.slice(0, 700)} ${[...logged].join(' | ').slice(0, 700)}`);
    } finally {
      await page?.close();
    }
  };
  /** Whether the stage shows anything at all. */
  const isBlank = async (page) => {
    const picture = await shot(page);
    await page.addStyleTag({ content: 'body>*{visibility:hidden!important}body>* *{visibility:hidden!important}' });
    const empty = await shot(page);
    return (await difference(page, picture, empty)) < 0.0005;
  };

  /** From server markup, as in a real app: errors, accessibility, cost, leftovers. */
  const asInAnApp = () =>
    on({ ssr: true, script: `${scripts.watch}\n${axe}` }, async (page, logged) => {
      await page.evaluate(() => window.watch.wait(600));
      const { mismatch, cost } = await page.evaluate(async () => {
        window.watch.reset();
        await window.watch.wait(400);
        const { frames, spent } = window.watch.stats;
        return { mismatch: window.stage?.problems ?? [], cost: frames ? spent / frames : 0 };
      });
      for (const text of mismatch) say('hydration', brief(text));
      if (cost > 9 && !(await page.evaluate(() => Boolean(document.querySelector('#root canvas'))))) problems.push(`(note) ${cost.toFixed(1)} ms of script per frame on this machine. Try to stay under 4.`);
      if (!(await page.evaluate(() => document.querySelector('#root .sp')))) say('root', 'No element with the class sp. Every piece has it on its root.');
      for (const text of await runAxe(page)) say('axe light', text);
      await page.evaluate(() => (document.documentElement.className = 'dark'));
      await page.evaluate(() => window.watch.wait(350));
      for (const text of await runAxe(page)) say('axe dark', text);

      const away = await page.evaluate(async () => {
        document.body.style.paddingTop = '4000px';
        window.scrollTo(0, 0);
        await window.watch.wait(300);
        window.watch.reset();
        await window.watch.wait(250);
        return window.watch.stats.frames;
      });
      if (away > 2) say('offscreen', `It drew ${away} frames in 250 ms while it was off screen. Use useFrame, Canvas or Shader from the kit.`);

      const left = await page.evaluate(async () => {
        document.body.style.paddingTop = '';
        await window.watch.wait(120);
        window.stage.root.unmount();
        await window.watch.wait(60);
        window.watch.reset();
        await window.watch.wait(150);
        return { frames: window.watch.stats.frames, listeners: window.watch.listeners(), nodes: [...document.body.children].filter((node) => node.id !== 'root' && node.tagName !== 'SCRIPT').map((node) => node.outerHTML.slice(0, 120)) };
      });
      if (left.frames > 1) say('cleanup', 'It keeps asking for frames after it is gone.');
      const own = Object.entries(left.listeners);
      if (own.length) say('cleanup', `Listeners left behind: ${own.map(([event, count]) => `${event} ×${count}`).join(', ')}`);
      if (left.nodes.length) say('cleanup', `Elements left in the page: ${left.nodes.join(' ')}`);
      for (const text of logged) say('console', text);
    });

  /** A small phone in both directions, and the keyboard. */
  const onAPhone = () =>
    on({ width: 320, height: 500, script: scripts.watch }, async (page) => {
      for (const dir of ['ltr', 'rtl']) {
        const wide = await page.evaluate(async (value) => {
          document.documentElement.dir = value;
          await window.watch.wait(120);
          // What still travels to its mirrored place would be measured half way.
          for (const animation of document.getAnimations()) if (animation.timeline === document.timeline && animation.effect.getComputedTiming().endTime !== Infinity) animation.finish();
          await window.watch.wait(80);
          return document.documentElement.scrollWidth;
        }, dir);
        if (wide > 320) say('narrow', `${wide} pixels wide on a 320 pixel screen (${dir}).`);
      }
      const focusable = await page.evaluate((selector) => {
        document.documentElement.dir = 'ltr';
        return document.querySelectorAll(`#root :is(${selector})`).length;
      }, FIRST);
      if (!focusable) return;
      await page.evaluate(() => window.watch.wait(150));
      await page.keyboard.press('Tab');
      const shown = await page.evaluate(async () => {
        await window.watch.wait(200);
        const element = document.activeElement;
        if (!element || element === document.body) return 'nothing';
        const ringed = (at) => {
          const style = at && getComputedStyle(at);
          return Boolean(style) && style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 1.5;
        };
        for (let step = 0, at = element; at && step < 4; step += 1, at = at.parentElement) if (ringed(at)) return 'ring';
        if ([...element.parentElement.children].some(ringed)) return 'ring';
        return `<${element.tagName.toLowerCase()} class="${element.className}">`;
      });
      if (shown === 'nothing') say('keyboard', 'Tab does not reach it.');
      else if (shown !== 'ring') say('focus', `No focus ring on ${shown}. Keep the outline the kit gives, or move it to the part people see.`);
    });

  /** Someone who asked for less motion. */
  const withLessMotion = () =>
    on({ reduced: true, script: scripts.watch }, async (page) => {
      const moving = await page.evaluate(async (properties) => {
        await window.watch.wait(550);
        const bad = document
          .getAnimations()
          .filter((animation) => animation.playState === 'running' && animation.timeline === document.timeline)
          .flatMap((animation) => {
            const names = new Set(animation.effect.getKeyframes().flatMap((frame) => Object.keys(frame)));
            const moved = properties.filter((property) => names.has(property));
            const endless = animation.effect.getComputedTiming().iterations === Infinity;
            return moved.length || endless ? [`${animation.animationName ?? animation.transitionProperty ?? 'animation'} (${moved.join(', ') || 'endless'})`] : [];
          });
        window.watch.reset();
        await window.watch.wait(250);
        return { bad: [...new Set(bad)], frames: window.watch.stats.frames };
      }, MOVING);
      if (moving.bad.length) say('reduced', `Still moving with reduced motion: ${moving.bad.slice(0, 4).join(', ')}`);
      if (moving.frames > 3) say('reduced', `It draws ${moving.frames} frames in 250 ms with reduced motion.`);
      if (await isBlank(page)) say('reduced', 'Nothing to see with reduced motion. Show the finished state.');
    });

  /** Only the server markup: no script, no theme. Then in forced colours. */
  const withoutScript = async () => {
    const page = await (await getBrowser()).newPage({ viewport: { width: 480, height: 400 } });
    try {
      const arrive = () =>
        page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((animation) => animation.effect.getComputedTiming().endTime !== Infinity).map((animation) => animation.finished.catch(() => undefined))), new Promise((resolve) => setTimeout(resolve, 7000))]).then(() => undefined));
      await page.goto(`http://127.0.0.1:${SITE}/__ssr?p=${encodeURIComponent(name)}`);
      await page.waitForTimeout(300);
      await arrive();
      const drawn = await page.evaluate(() => !document.body.querySelector('canvas'));
      if (drawn && (await isBlank(page))) say('no script', 'Without JavaScript there is nothing to see. The server has to send the finished content.');
      await page.goto(`http://127.0.0.1:${SITE}/__ssr?p=${encodeURIComponent(name)}`);
      await page.emulateMedia({ forcedColors: 'active' });
      await page.waitForTimeout(300);
      await arrive();
      if (drawn && (await isBlank(page))) say('forced colours', 'Nothing is left in high contrast mode. Backgrounds and shadows are removed there: use a border, or forced-color-adjust on what carries meaning.');
    } catch (error) {
      say('broken', error.message.slice(0, 500));
    } finally {
      await page.close();
    }
  };

  /** Does it do what it says? */
  const doesItMove = async () => {
    try {
      const { meta, frames } = await takeFrames(name, { width: 360, compare: true });
      const most = Math.max(...frames.slice(1));
      if (most < 0.0008) say('still', `Nothing visible changes on ${meta.play}. Change \`play\` in the demo, or make it move.`);
    } catch (error) {
      say('film', error.message.slice(0, 500));
    }
  };

  await Promise.all([asInAnApp(), onAPhone()]);
  if (!problems.some((problem) => problem.startsWith('[broken]'))) await Promise.all([withLessMotion(), withoutScript(), doesItMove()]);
  return problems;
}

// --- types -----------------------------------------------------------------

let types;
function checkTypes() {
  types ??= new Promise((done) => {
    // Everyone who asks in the next moment gets the same answer.
    setTimeout(() => {
      types = undefined;
      const options = ['-p', 'tsconfig.json', '--pretty', 'false', '--incremental', '--tsBuildInfoFile', join(root, 'node_modules/.cache/pieces.tsbuildinfo')];
      const tsc = spawn(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), ...options], { cwd: root });
      let output = '';
      tsc.stdout.on('data', (chunk) => (output += chunk));
      tsc.stderr.on('data', (chunk) => (output += chunk));
      tsc.on('close', () => done(output));
    }, 700);
  });
  return types;
}

// --- http ------------------------------------------------------------------

const routes = {
  '/check': async ({ names }) => {
    refresh();
    const output = checkTypes();
    const results = await Promise.all(names.map((name) => enqueue(`check ${name}`, () => check(name)).then((problems) => [name, problems], (error) => [name, [`[broken] ${error.message}`]])));
    const text = await output;
    return {
      results: Object.fromEntries(results),
      types: text.split('\n').filter((line) => names.some((name) => line.includes(`src/${name}.`)) || /src\/kit\//.test(line)),
    };
  },
  '/film': (body) => {
    refresh();
    return enqueue(`film ${body.names.join(' ')}`, () => film(body));
  },
  '/still': (body) => {
    refresh();
    return enqueue(`still ${body.name}`, () => still(body));
  },
  '/types': async () => ({ output: await checkTypes() }),
};

createServer(async (request, response) => {
  const reply = (status, value) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(value));
  };
  if (request.url === '/status') return reply(200, { running: [...running].map(({ label }) => label), waiting: waiting.length });
  const route = routes[request.url ?? ''];
  if (!route || request.method !== 'POST') return reply(404, { error: 'Not found' });
  let text = '';
  for await (const chunk of request) text += chunk;
  try {
    return reply(200, await route(JSON.parse(text || '{}')));
  } catch (error) {
    return reply(500, { error: String(error?.stack ?? error) });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Pieces: http://127.0.0.1:${SITE}  (checks on ${PORT})`));
