/**
 * One long-lived process that runs component tests, type checks and
 * screenshots on request, one at a time. Starting Vitest and a browser is the
 * slow, memory-hungry part, so doing it once keeps the feedback loop to a few
 * seconds even on a busy laptop.
 *
 *   pnpm workbench            start it
 *   pnpm check button         lint, types and tests for one component
 *   pnpm shot button          a picture of its examples
 *   pnpm film toggle-group basic --do click:Month   how it moves, frame by frame
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { chromium } from 'playwright';
import { createServer as createVite } from 'vite';
import { createVitest } from 'vitest/node';
import { freeMegabytes, heavy, stepBack, waitForRoom, watchOver } from '../../../tools/lib/gentle.mjs';

stepBack();

const PORT = 4871;
const root = fileURLToPath(new URL('..', import.meta.url));
const shots = resolve(root, '../../.snitt/shots');
mkdirSync(shots, { recursive: true });

// One job that goes wrong must not take everybody else's with it.
process.on('unhandledRejection', (error) => console.log('A job went wrong:', error));

// --- queues ----------------------------------------------------------------

/**
 * Tests, types and pictures each have their own line, so a slow test run does
 * not hold up a screenshot. Inside a line it is one at a time.
 */
const lines = new Map();
const running = new Map();

function enqueue(line, label, job, isNeeded = () => true) {
  const queue = lines.get(line) ?? { tail: Promise.resolve(), waiting: 0 };
  lines.set(line, queue);
  queue.waiting += 1;
  const run = queue.tail.then(async () => {
    const start = performance.now();
    running.set(line, { label, since: Date.now() });
    try {
      if (!isNeeded()) return undefined;
      return await heavy(async () => {
        await waitForRoom(ROOM[line] ?? 600, { label, makeRoom: () => (line === 'tests' ? makeRoomForTests() : closeTestBrowser()) });
        return job();
      });
    } finally {
      running.delete(line);
      queue.waiting -= 1;
      console.log(`${new Date().toTimeString().slice(0, 8)} ${line} ${label} ${((performance.now() - start) / 1000).toFixed(1)}s, ${queue.waiting} waiting, ${freeMegabytes()} MB free`);
    }
  });
  queue.tail = run.catch(() => undefined);
  return run;
}

/** What each kind of job may need, in megabytes. */
const ROOM = { tests: 900, types: 500, pictures: 300 };

/** Gives up on a job that never comes back, so the line keeps moving. */
function withLimit(promise, milliseconds, onLimit) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => {
      onLimit?.();
      reject(new Error(`Gave up after ${milliseconds / 1000} seconds. Look for a render loop or an effect that never ends, or try again if the machine is busy.`));
    }, milliseconds);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

// --- tests -----------------------------------------------------------------

let vitestReady;
/** Tests that wait have not begun, so their own browser from the last run stands idle as well. */
async function makeRoomForTests() {
  await closePageBrowser();
  await closeTestBrowser({ idle: true });
}
async function closeTestBrowser({ idle = !running.has('tests') } = {}) {
  const ready = vitestReady;
  if (!ready || !idle) return;
  vitestReady = undefined;
  seen.clear();
  await ready.then((vitest) => vitest.close()).catch(() => undefined);
}

function getVitest() {
  vitestReady ??= (async () => {
    const vitest = await createVitest(
      { root, config: join(root, 'vitest.config.ts'), project: ['browser', 'node'], watch: true, standalone: true, reporters: [{}] },
      { server: { watch: null } },
    );
    await vitest.standalone();
    return vitest;
  })();
  return vitestReady;
}

const seen = new Map();
/** Files written since `memory` was last used. The watcher is off, so nothing else tells Vite. */
function changedFiles(memory, directory = join(root, 'src'), found = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) changedFiles(memory, path, found);
    else {
      const { mtimeMs } = statSync(path);
      if (memory.get(path) !== mtimeMs) found.push(path.replaceAll('\\', '/'));
      memory.set(path, mtimeMs);
    }
  }
  return found;
}

// Colour codes help in a terminal and get in the way everywhere else.
// The cause is where Playwright says why a click or a hover never happened.
const plain = (error) =>
  stripVTControlCharacters(`${error?.stack ?? error?.message ?? String(error)}${error?.cause?.message ? `\nCause: ${error.cause.message}` : ''}`).slice(0, 2500);

function outcome(testCase) {
  const result = testCase.result();
  return {
    name: testCase.fullName,
    state: result.state,
    errors: (result.errors ?? []).map(plain),
  };
}

/** Drops everything that may have gone stale since the last run. */
function refresh(vitest) {
  const changed = changedFiles(seen);
  const stale = new Set(changed);
  // Tailwind only sees a class in a new file when its own stylesheet is rebuilt,
  // and a test only sees a new example when its glob is expanded again.
  if (changed.length) stale.add(join(root, 'test/test.css').replaceAll('\\', '/'));
  for (const file of changed) {
    const match = /^(.*\/components\/([^/]+))\//.exec(file);
    if (match) stale.add(`${match[1]}/${match[2]}.test.tsx`);
  }
  for (const file of stale) vitest.invalidateFile(file);
}

const RUN_LIMIT = 90_000;

/** Test files of a component. `hooks`, `lib` and `theme` sit next to `components`. */
function belongsTo(moduleId, components) {
  return components.some((name) =>
    // Blocks are asked for as `blocks/<name>`.
    moduleId.includes(existsSync(join(root, 'src/components', name)) ? `/src/components/${name}/` : `/src/${name}/`),
  );
}

const asked = [];
const MOST_AT_ONCE = 6;

/**
 * Whoever is waiting goes along with the next run. Files run side by side, so
 * four requests together take little longer than one.
 */
function askForTests({ components }) {
  return new Promise((resolve, reject) => {
    asked.push({ components, resolve, reject });
    void enqueue('tests', components.join(' '), async () => {
      const batch = [];
      let size = 0;
      while (asked.length && (!batch.length || size + asked[0].components.length <= MOST_AT_ONCE)) {
        size += asked[0].components.length;
        batch.push(asked.shift());
      }
      if (!batch.length) return;
      try {
        const run = await runTests(batch.flatMap((request) => request.components));
        for (const request of batch) request.resolve(run(request.components));
      } catch (error) {
        for (const request of batch) request.reject(error);
      }
      // Not needed when someone before us already took this request along.
    }, () => asked.some((request) => request.resolve === resolve)).catch((error) => {
      // It never got to run, for want of memory for example.
      const at = asked.findIndex((request) => request.resolve === resolve);
      if (at >= 0) asked.splice(at, 1);
      reject(error);
    });
  });
}

/** Runs the files and returns a function that picks out the results for some components. */
async function runTests(components) {
  const vitest = await getVitest();
  refresh(vitest);
  const specs = (await vitest.globTestSpecifications()).filter(({ moduleId }) => belongsTo(moduleId, components));

  const run = (some) =>
    withLimit(vitest.runTestSpecifications(some, false), RUN_LIMIT + some.length * 15_000, () => {
      // A page stuck in a loop cannot be cancelled. Start over with a new browser.
      vitestReady = undefined;
      seen.clear();
      void vitest.close().catch(() => undefined);
    });
  const ran = new Map();
  const unhandledErrors = [];
  // Under pressure Vitest sometimes comes back without a file. Ask again before saying anything about it.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const left = specs.filter(({ moduleId }) => !ran.has(moduleId));
    if (!left.length) break;
    const result = await run(left);
    unhandledErrors.push(...result.unhandledErrors);
    // Vitest also hands back the files of earlier runs.
    for (const module of result.testModules) if (left.some(({ moduleId }) => moduleId === module.moduleId)) ran.set(module.moduleId, module);
  }
  return (own) => {
    const modules = [...ran.values()].filter(({ moduleId }) => belongsTo(moduleId, own));
    const silent = specs.filter(({ moduleId }) => belongsTo(moduleId, own) && !ran.has(moduleId));
    return {
      tests: modules.flatMap((module) => [...module.children.allTests()].map(outcome)),
      problems: [
        ...(modules.length || silent.length ? [] : [`No test file for ${own.join(', ')}`]),
        ...silent.map(({ moduleId }) => `${moduleId.split('/').at(-1)} did not run. Try again.`),
        ...modules.flatMap((module) => module.errors().map(plain)),
        ...unhandledErrors.map(plain),
      ],
    };
  };
}

// --- types -----------------------------------------------------------------

let typesWaiting;
/** Several people asking at once get the same answer from one run. */
function checkTypes() {
  typesWaiting ??= enqueue('types', 'all', () => {
    typesWaiting = undefined;
    return runTypes();
  });
  return typesWaiting;
}

function runTypes() {
  return new Promise((done) => {
    const cache = join(root, 'node_modules/.cache/workbench.tsbuildinfo');
    const options = ['-p', 'tsconfig.json', '--pretty', 'false', '--incremental', '--tsBuildInfoFile', cache];
    const tsc = spawn(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), ...options], { cwd: root });
    let output = '';
    tsc.stdout.on('data', (chunk) => (output += chunk));
    tsc.stderr.on('data', (chunk) => (output += chunk));
    tsc.on('close', (code) => done({ ok: code === 0, output }));
  });
}

// --- screenshots -----------------------------------------------------------

let pageReady;
/** Only the browser. The server behind it stays, it is small and slow to start. */
async function closePageBrowser() {
  const ready = pageReady;
  if (!ready || running.has('pictures')) return;
  pageReady = ready.then(async ({ browser, vite }) => {
    // It may have been closed before, by whoever needed the memory first.
    await browser?.close().catch(() => undefined);
    return { browser: undefined, vite };
  });
  await pageReady;
}
/** Drawn by the processor, so our pictures neither depend on a graphics driver nor disturb it. */
const BROWSER = {
  args: [
    '--disable-gpu',
    '--js-flags=--max-old-space-size=768',
    // Headless Chromium reports no hover and a coarse pointer, which hides hover styles on desktop pictures.
    '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
  ],
};
async function getBrowser() {
  pageReady ??= (async () => {
    const vite = await createVite({ configFile: join(root, 'workbench/vite.config.ts') });
    await vite.listen();
    return { browser: await chromium.launch(BROWSER), vite };
  })();
  const ready = await pageReady;
  if (!ready.browser?.isConnected()) pageReady = Promise.resolve({ ...ready, browser: await chromium.launch(BROWSER) });
  return pageReady;
}

/**
 * `click:Open menu`, `press:ArrowDown`, `hover:Save`, `type:hello`, `wait:300`,
 * `down:css:.handle`, `drag:10,10,200,40`, `dragover:` or `drop:[data-slot=file-upload-dropzone]`.
 */
async function act(page, step) {
  const at = step.indexOf(':');
  const verb = step.slice(0, at);
  const value = step.slice(at + 1);
  const named = (exact) =>
    ['button', 'combobox', 'textbox', 'searchbox', 'checkbox', 'radio', 'switch', 'slider']
      .map((role) => page.getByRole(role, { name: value, exact }))
      .reduce((either, locator) => either.or(locator));
  // The whole name first: `click:Day` must not press “Today”.
  const find = async () => {
    if (value.startsWith('css:')) return page.locator(value.slice(4)).first();
    const whole = named(true).or(page.getByText(value, { exact: true }));
    return (await whole.count()) ? whole.first() : named(false).first();
  };
  const target = () => ({
    click: async (options) => (await find()).click(options),
    hover: async () => (await find()).hover(),
    focus: async () => (await find()).focus(),
    boundingBox: async () => (await find()).boundingBox(),
  });
  if (verb === 'click') await target().click();
  else if (verb === 'rightclick') await target().click({ button: 'right' });
  else if (verb === 'hover') await target().hover();
  else if (verb === 'focus') await target().focus();
  else if (verb === 'css') await page.locator(value).first().click();
  else if (verb === 'down') {
    const box = await target().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
  } else if (verb === 'up') await page.mouse.up();
  else if (verb === 'move') {
    const [x, y] = value.split(',').map(Number);
    await page.mouse.move(x, y, { steps: 12 });
  }
  else if (verb === 'at') {
    const [x, y] = value.split(',').map(Number);
    await page.mouse.click(x, y);
  }
  else if (verb === 'drag') {
    const [x1, y1, x2, y2] = value.split(',').map(Number);
    await page.mouse.move(x1, y1);
    await page.mouse.down();
    await page.mouse.move(x2, y2, { steps: 12 });
    await page.mouse.up();
  } else if (verb === 'dragover' || verb === 'drop') {
    // Two small files, held over a place or let go there.
    await page.locator(value).first().evaluate((element, type) => {
      const files = new DataTransfer();
      for (const name of ['jacket.jpg', 'invoice.pdf']) files.items.add(new File(['x'], name, { type: name.endsWith('jpg') ? 'image/jpeg' : 'application/pdf' }));
      const init = { bubbles: true, cancelable: true, dataTransfer: files };
      element.dispatchEvent(new DragEvent('dragenter', init));
      element.dispatchEvent(new DragEvent('dragover', init));
      if (type === 'drop') element.dispatchEvent(new DragEvent('drop', init));
    }, verb);
  } else if (verb === 'press') await page.keyboard.press(value);
  else if (verb === 'type') await page.keyboard.type(value);
  else if (verb === 'wait') await page.waitForTimeout(Number(value));
  else throw new Error(`Unknown step "${step}"`);
}

async function openPage(browser, { component, example, block = false, url, theme, dir, density, width, height, forced = false, clock = false }, scale, logged) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
    forcedColors: forced ? 'active' : 'none',
    hasTouch: width < 600,
    // So a copy succeeds and its success can be seen.
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  await page.addInitScript(() => {
    window.realFrame = window.requestAnimationFrame.bind(window);
  });
  if (clock) await page.clock.install();
  // A name nobody has should fail fast, not hold up everyone waiting for a picture.
  page.setDefaultTimeout(6000);
  const note = (text) => logged.add(text.slice(0, 600));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') note(message.text());
  });
  page.on('pageerror', (error) => note(String(error)));
  if (url) {
    // A page of the website: the theme is what someone chose earlier.
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
  } else {
    const query = new URLSearchParams({ [block ? 'b' : 'c']: component, theme, dir });
    if (example) query.set('e', example);
    if (density) query.set('density', density);
    await page.goto(`http://127.0.0.1:4872/?${query}`, { waitUntil: 'load' });
    await page.waitForSelector('[data-ready]', { timeout: 30_000 });
  }
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** The same page in each mode. Changing the class is enough, so nothing is loaded or clicked twice. */
async function capture(browser, options, scale, logged) {
  let page;
  try {
    page = await openPage(browser, { ...options, theme: options.themes[0] }, scale, logged);
    for (const step of options.steps) await act(page, step);
    await page.waitForTimeout(350);
    const pictures = [];
    for (const theme of options.themes) {
      if (pictures.length) {
        await page.evaluate((name) => {
          document.documentElement.classList.remove('light', 'dark');
          document.documentElement.classList.add(name);
        }, theme);
        await page.waitForTimeout(300);
      }
      // Popups live outside <main>, so once something was opened take the whole window.
      const whole = options.block || options.url;
      pictures.push(whole ? await page.screenshot({ fullPage: options.full }) : options.steps.length ? await page.screenshot() : await page.locator('main').screenshot());
    }
    return pictures;
  } catch (error) {
    throw new Error(`${error.message}\n${[...logged].join('\n')}`);
  } finally {
    await page?.close();
  }
}

/**
 * Freezes every running animation at `time`, so slow screenshots still show
 * exact frames. One that a timer started later counts from when it was first seen.
 */
function freezeAt(time) {
  window.firstSeen ??= new WeakMap();
  for (const animation of document.getAnimations()) {
    // Tied to a scroll position, not to time.
    if (animation.timeline !== document.timeline) continue;
    // Stopped by its own style sheet, such as a marquee under the pointer.
    if (animation instanceof CSSAnimation && animation.effect.target) {
      const { animationName, animationPlayState } = getComputedStyle(animation.effect.target, animation.effect.pseudoElement);
      const states = animationPlayState.split(', ');
      if (states[Math.max(0, animationName.split(', ').indexOf(animation.animationName)) % states.length] === 'paused') continue;
    }
    if (!window.firstSeen.has(animation)) window.firstSeen.set(animation, time);
    const at = time - window.firstSeen.get(animation);
    const { endTime, iterations } = animation.effect.getComputedTiming();
    animation.pause();
    // Past its end it is let go, so what waits for it can happen.
    if (iterations !== Infinity && at >= Number(endTime)) animation.finish();
    else animation.currentTime = at;
  }
}

/** Timers and frames of the page's own clock, sixteen milliseconds at a time. */
const TICK = 16;

/** A strip of frames showing how the last step moves. */
async function takeFilm({ component, example, block, url, theme = 'light', dir = 'ltr', width, height, steps, times, clock = false }) {
  const { browser } = await readyBrowser();
  const logged = new Set();
  let page;
  try {
    page = await openPage(browser, { component, example, block, url, theme, dir, width, height, clock }, 1, logged);
    const last = steps.at(-1);
    for (const step of steps.slice(0, -1)) await act(page, step);
    if (clock) {
      await page.clock.runFor(700);
      // Installed, the clock still runs by itself. Stop it, or what script moves is long on its way in the first frame.
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
    } else await page.waitForTimeout(700);
    // Hold everything the last step starts from its very first frame.
    await page.evaluate(() => {
      const hold = () => {
        for (const animation of document.getAnimations()) {
          if (animation.playState === 'running' && animation.timeline === document.timeline) animation.pause();
        }
        window.holding = window.realFrame(hold);
      };
      hold();
    });
    await act(page, last);
    await page.waitForTimeout(120);
    if (!clock) await page.evaluate(() => cancelAnimationFrame(window.holding));
    const frames = [];
    let now = 0;
    await page.evaluate(freezeAt, 0);
    for (const time of times) {
      while (clock && now < time) {
        const step = Math.min(TICK, time - now);
        now += step;
        await page.clock.runFor(step);
        await page.evaluate(freezeAt, now);
      }
      await page.evaluate(freezeAt, time);
      frames.push({ time, picture: (await page.screenshot()).toString('base64') });
    }
    const columns = Math.min(times.length, width > 420 ? 2 : 4);
    const sheet = await browser.newPage({ viewport: { width: (width + 8) * columns, height: 200 } });
    await sheet.setContent(
      `<body style="margin:0;display:grid;grid-template-columns:repeat(${columns},${width}px);gap:8px;font:12px sans-serif;background:#888">${frames
        .map(({ time, picture }) => `<div><div style="color:#fff;padding:2px 4px">${time} ms</div><img style="display:block" src="data:image/png;base64,${picture}"></div>`)
        .join('')}</body>`,
    );
    const verb = last.replace(/[^\w]+/g, '-').toLowerCase();
    const file = join(shots, `film-${[component, example, theme, dir === 'rtl' && 'rtl', verb].filter(Boolean).join('-')}.png`);
    await sheet.screenshot({ path: file, fullPage: true });
    await sheet.close();
    return { file, logged: [...logged] };
  } catch (error) {
    throw new Error(`${error.message}\n${[...logged].join('\n')}`);
  } finally {
    await page?.close();
  }
}

const pictured = new Map();
/** Drops only what was written since the last picture, so the rest does not have to be compiled again. */
async function readyBrowser() {
  const ready = await getBrowser();
  const changed = changedFiles(pictured);
  if (changed.length) {
    const { moduleGraph } = ready.vite.environments.client;
    // Tailwind has to look for new classes, and the list of examples may be longer now.
    for (const file of [...changed, ...['workbench.css', 'main.tsx'].map((name) => join(root, 'workbench', name).replaceAll('\\', '/'))]) {
      for (const module of moduleGraph.getModulesByFile(file) ?? []) moduleGraph.invalidateModule(module);
    }
  }
  return ready;
}

/** One picture with the modes side by side. */
async function takeShot({ component, example, block, url, full = false, themes, dir = 'ltr', density, width, height, forced = false, steps = [] }) {
  const { browser } = await readyBrowser();
  const logged = new Set();
  const scale = themes.length > 1 ? 1 : 1.5;
  const pictures = await capture(browser, { component, example, block, url, full, themes, dir, density, width, height, forced, steps }, scale, logged);
  const name = [component, example, themes.length > 1 ? 'both' : themes[0], dir === 'rtl' && 'rtl', density, width, forced && 'forced', steps.length && 'acted']
    .filter(Boolean)
    .join('-');
  const file = join(shots, `${name}.png`);
  if (pictures.length === 1) {
    writeFileSync(file, pictures[0]);
  } else {
    const sheet = await browser.newPage({ viewport: { width: (width + 12) * pictures.length, height: 200 } });
    const images = pictures.map((picture) => `<img src="data:image/png;base64,${picture.toString('base64')}">`).join('');
    await sheet.setContent(`<body style="margin:0;display:flex;gap:12px;align-items:flex-start">${images}</body>`);
    await sheet.screenshot({ path: file, fullPage: true });
    await sheet.close();
  }
  return { file, logged: [...logged] };
}

// --- the rest of the machine ------------------------------------------------

watchOver({
  isBusy: () => running.size > 0,
  close: () => Promise.all([closePageBrowser(), closeTestBrowser()]),
  // In the middle of a run there is nothing to wait for: whoever asked gets an error and can ask again.
  onDanger: () => {
    void closePageBrowser();
    if (freeMegabytes() > 450 || !vitestReady) return;
    const ready = vitestReady;
    vitestReady = undefined;
    seen.clear();
    void ready.then((vitest) => vitest.close()).catch(() => undefined);
  },
});

// --- http ------------------------------------------------------------------

const routes = {
  '/test': askForTests,
  '/types': checkTypes,
  '/shot': (body) => enqueue('pictures', `shot ${body.component}`, () => withLimit(takeShot(body), 120_000)),
  '/film': (body) => enqueue('pictures', `film ${body.component}`, () => withLimit(takeFilm(body), 120_000)),
};

createServer(async (request, response) => {
  const reply = (status, value) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(value));
  };
  if (request.url === '/status') {
    return reply(200, {
      running: Object.fromEntries([...running].map(([line, { label, since }]) => [line, `${label}, ${Math.round((Date.now() - since) / 1000)}s`])),
      waiting: Object.fromEntries([...lines].map(([line, queue]) => [line, queue.waiting])),
    });
  }
  const route = routes[request.url ?? ''];
  if (!route || request.method !== 'POST') return reply(404, { error: 'Not found' });
  let text = '';
  for await (const chunk of request) text += chunk;
  try {
    return reply(200, await route(JSON.parse(text || '{}')));
  } catch (error) {
    return reply(500, { error: String(error?.stack ?? error) });
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Workbench: http://127.0.0.1:4872  (checks on ${PORT})`);
  if (process.argv.includes('--open')) void getBrowser();
});
