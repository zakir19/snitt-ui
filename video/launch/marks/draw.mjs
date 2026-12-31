/**
 * Draws the mark in its materials.
 *
 *   node marks/draw.mjs look             one small picture of each, on a sheet
 *   node marks/draw.mjs all [names]      the pictures of the film, in build/marks
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { open } from '../render.mjs';

/** In the order of the film. Each is seen twice, from two places, so the mark turns while it changes. */
export const ORDER = ['cobalt', 'butter', 'wood', 'knit', 'cheese', 'marble', 'melon', 'chrome', 'cake', 'turf', 'terrazzo', 'sponge', 'jelly', 'chocolate', 'brick', 'cobalt'];
export const angle = (step) => {
  const share = step / (ORDER.length * 2 - 1);
  return [0.5 * Math.sin(share * Math.PI * 2.2 - 0.9), -0.44 - 0.2 * Math.sin(share * Math.PI * 2 + 0.5)];
};

const [job, only] = process.argv.slice(2);
const folder = fileURLToPath(new URL('../build/marks/', import.meta.url));
mkdirSync(folder, { recursive: true });
const page = await open('marks.html', { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await page.tab.waitForFunction(() => window.names || undefined, undefined, { timeout: 15_000 });
const draw = async (file, ...what) => {
  const from = performance.now();
  const data = await page.tab.evaluate((what) => window.draw(...what), what);
  writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
  return Math.round(performance.now() - from);
};
try {
  if (job === 'look') {
    const names = only ? only.split(',') : [...new Set(ORDER)];
    for (const [index, name] of names.entries()) console.log(name, await draw(`${folder}look-${String(index).padStart(2, '0')}.jpg`, name, ...angle(ORDER.indexOf(name) * 2), 1, 3), 'ms');
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', `${folder}look-%02d.jpg`, '-frames:v', '1', '-vf', `trim=end_frame=${names.length},tile=${Math.min(4, names.length)}x${Math.ceil(names.length / 4)}:padding=4`, '-q:v', '3', `${folder}look.jpg`]);
  } else {
    for (const [index, name] of ORDER.entries()) {
      if (only && !only.split(',').includes(name)) continue;
      for (const half of [0, 1]) {
        const file = `${folder}${String(index * 2 + half).padStart(2, '0')}.jpg`;
        if (!only && existsSync(file)) continue;
        console.log(name, half, await draw(file, name, ...angle(index * 2 + half), 2, 1), 'ms');
      }
    }
  }
} catch (error) {
  console.log(String(error).slice(0, 1500), page.faults.join('\n').slice(0, 1500));
}
await page.close();
