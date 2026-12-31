/**
 * Draws the film.
 *
 *   node render.mjs build                          the page the film is played on
 *   node render.mjs stills 0,1.5,4 [name]          single pictures, and all of them on one sheet
 *   node render.mjs cues                           what can be heard and when, for sound/score.py
 *   node render.mjs chat                           the chat's last picture, for the wall
 *   node render.mjs strip 2.2 2.8 12 [name]        a movement in twelve steps
 *   node render.mjs film [from] [to]               pictures to video, in pieces of a few seconds
 *   node render.mjs join [name]                    the pieces and build/sound.wav, as one file
 */
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { constants, freemem, setPriority } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const out = join(here, 'build');
const FPS = 60;
const [job, ...rest] = process.argv.slice(2);
setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL);
const run = (command, args, options = {}) => {
  const { status, stderr } = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 1e8, ...options });
  if (status) throw new Error(`${command} ${args.join(' ').slice(0, 400)}\n${stderr}`);
};

async function build() {
  const { build: make } = await import(pathToFileURL(join(root, 'apps/docs/node_modules/vite/dist/node/index.js')).href);
  await make({ configFile: join(here, 'vite.config.mjs'), logLevel: 'error' });
  // Pictures that were drawn before, next to the page that shows them.
  for (const name of ['marks', 'wall']) if (existsSync(join(out, name))) cpSync(join(out, name), join(out, 'page', name), { recursive: true });
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
function serve(folder) {
  return new Promise((done) => {
    const server = createServer((request, response) => {
      const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
      const file = join(folder, path === '/' ? 'index.html' : path);
      if (!file.startsWith(folder) || !existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      createReadStream(file).pipe(response);
    });
    server.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }));
  });
}

export async function open(page = '', { width = 1920, height = 1080, scale = 1, args = [] } = {}) {
  const { chromium } = createRequire(join(root, 'packages/react/package.json'))('playwright');
  const server = await serve(join(out, 'page'));
  // No graphics driver: this laptop has gone down with it under load.
  const browser = await chromium.launch({ args: ['--disable-gpu', '--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text', '--hide-scrollbars', ...args] });
  const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  const faults = [];
  tab.on('pageerror', (error) => faults.push(error.stack ?? error.message));
  tab.on('console', (message) => message.type() === 'error' && faults.push(message.text()));
  await tab.goto(server.url + page);
  return { tab, faults, close: async () => (await browser.close(), server.close()) };
}

async function openFilm() {
  const film = await open();
  await film.tab.waitForFunction(() => window.film || undefined, undefined, { timeout: 20_000, polling: 100 }).catch(() => {
    throw new Error(film.faults.join('\n') || 'The film did not start');
  });
  await film.tab.evaluate(() => window.film.ready);
  const wire = await film.tab.context().newCDPSession(film.tab);
  const picture = async () => Buffer.from((await wire.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, 'base64');
  /** Goes to `t`. A live scene is played from its beginning, without taking pictures. */
  let last = -1;
  const go = async (t) => {
    await film.tab.evaluate(async ([t, last]) => {
      for (const from of window.film.liveFrom(t)) {
        const start = Math.max(from, last);
        for (let step = start; step < t; step += 1 / 60) await window.film.seek(step);
      }
      await window.film.seek(t);
    }, [t, last]);
    last = t;
  };
  return { ...film, picture, go };
}

const sheet = (folder, count, name, columns, width) =>
  run('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', join(folder, '%03d.png'), '-vf', `scale=${width}:-2:flags=area,tile=${columns}x${Math.ceil(count / columns)}:padding=6:color=0x888888`, '-frames:v', '1', '-q:v', '3', join(out, `${name}.jpg`)]);

async function stills(times, name, columns = 4, width = 480) {
  const folder = join(out, 'stills', name);
  mkdirSync(folder, { recursive: true });
  const film = await openFilm();
  for (const [index, time] of times.entries()) {
    await film.go(time);
    writeFileSync(join(folder, `${String(index).padStart(3, '0')}.png`), await film.picture());
  }
  if (film.faults.length) console.log([...new Set(film.faults)].join('\n').slice(0, 3000));
  await film.close();
  sheet(folder, times.length, name, columns, width);
  console.log(join(out, `${name}.jpg`));
}

/** The pieces in a row, with the sound, as the file to publish. */
function joinPieces(name = 'snitt-launch.mp4') {
  const pieces = join(out, 'pieces');
  // Pieces of an earlier version may start at other frames, so only those that follow on from each other count.
  const all = readdirSync(pieces).filter((file) => file.endsWith('.mkv')).sort();
  const files = [];
  for (let next = 0; ; ) {
    const file = all.find((name) => Number(name.slice(0, 5)) === next);
    if (!file) break;
    files.push(file);
    next += Number(spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', join(pieces, file)], { encoding: 'utf8' }).stdout);
  }
  writeFileSync(join(pieces, 'list.txt'), files.map((file) => `file '${file}'`).join('\n'));
  const tags = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(pieces, 'list.txt'), '-i', join(out, 'sound.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-profile:v', 'high', '-pix_fmt', 'yuv420p', ...tags, '-threads', '8', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', join(out, name)]);
  console.log(join(out, name));
}

async function film(from = 0, to) {
  const page = await openFilm();
  const { length, cues } = await page.tab.evaluate(() => ({ length: window.film.length, cues: window.film.cues }));
  writeFileSync(join(out, 'cues.json'), JSON.stringify({ length, cues }, null, 1));
  const [first, end] = [Math.round(from * FPS), Math.round((to ?? length) * FPS)];
  const LONGEST = 120;
  const started = performance.now();
  const pieces = join(out, 'pieces');
  mkdirSync(pieces, { recursive: true });
  // How many pictures each frame is made of: a fast one eight, a calm one only one.
  const counts = await page.tab.evaluate(([first, end, FPS]) => Array.from({ length: end - first }, (_, index) => window.film.blur((first + index) / FPS)), [first, end, FPS]);
  if (first) await page.go((first - 0.5) / FPS);
  for (let piece = first; piece < end; ) {
    const count = counts[piece - first];
    let stop = piece + 1;
    while (stop < end && stop - piece < LONGEST && counts[stop - first] === count) stop += 1;
    const blend = count > 1 ? `tmix=frames=${count}:weights=${Array(count).fill(1).join(' ')},select='eq(mod(n,${count}),${count - 1})',setpts=N/${FPS}/TB,` : '';
    const file = join(pieces, `${String(piece).padStart(5, '0')}.mkv`);
    const encoder = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(FPS * count), '-i', '-', '-vf', `${blend}scale=out_color_matrix=bt709:out_range=tv,format=yuv444p`, '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-qp', '8', '-threads', '3', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((done) => encoder.on('close', done));
    for (let frame = piece; frame < stop; frame += 1) {
      for (let part = 0; part < count; part += 1) {
        await page.go(frame / FPS + (part / count) * (0.6 / FPS));
        if (!encoder.stdin.write(await page.picture())) await new Promise((done) => encoder.stdin.once('drain', done));
      }
    }
    encoder.stdin.end();
    await closed;
    const done = (stop - first) / (end - first);
    const spent = (performance.now() - started) / 1000;
    console.log(`${(stop / FPS).toFixed(1)}s  ${Math.round(done * 100)}%  ${spent.toFixed(0)}s, ${Math.round(freemem() / 1048576)} MB free`);
    piece = stop;
  }
  if (page.faults.length) console.log([...new Set(page.faults)].join('\n').slice(0, 3000));
  await page.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (job === 'build') await build();
  else if (job === 'stills') await stills(rest[0].split(',').map(Number), rest[1] ?? 'stills', Number(rest[2] ?? 4), Number(rest[3] ?? 480));
  else if (job === 'strip') {
    const [a, b, count] = rest.map(Number);
    await stills(Array.from({ length: count }, (_, index) => a + ((b - a) * index) / (count - 1)), rest[3] ?? 'strip', Number(rest[4] ?? 4), Number(rest[5] ?? 480));
  } else if (job === 'film') await film(...rest.map(Number));
  else if (job === 'cues') {
    const film = await openFilm();
    const heard = await film.tab.evaluate(() => ({ length: window.film.length, cues: window.film.cues }));
    writeFileSync(join(out, 'cues.json'), JSON.stringify(heard, null, 1));
    console.log(`${heard.length.toFixed(3)}s, ${heard.cues.length} sounds`);
    await film.close();
  } else if (job === 'chat') {
    // The last picture of the chat, for its piece on the wall.
    const film = await openFilm();
    const end = await film.tab.evaluate(() => window.film.beat * 62);
    await film.go(end - 0.004);
    const box = await film.tab.evaluate(() => {
      const { left, top, width, height } = document.querySelector('.chat-card').getBoundingClientRect();
      return { x: left, y: top, w: width, h: height };
    });
    await film.tab.evaluate(() => (document.querySelectorAll('canvas, .sky').forEach((element) => (element.style.display = 'none')), (document.querySelector('.chat-card').style.boxShadow = 'none')));
    mkdirSync(join(out, 'wall'), { recursive: true });
    await film.tab.screenshot({ path: join(out, 'wall/chat.png'), clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
    writeFileSync(join(out, 'wall/chat.json'), JSON.stringify(box));
    console.log(box);
    await film.close();
  } else if (job === 'join') joinPieces(rest[0]);
  else console.log('build | chat | join | cues | stills | strip | film');
}
