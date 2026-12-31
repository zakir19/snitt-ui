/** Takes a picture of every component, running, for the wall at the end of the film: `node wall/shoot.mjs`. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { open } from '../render.mjs';

const folder = fileURLToPath(new URL('../build/wall/', import.meta.url));
mkdirSync(folder, { recursive: true });
const page = await open('wall.html', { width: 900, height: 1400, scale: 1.5 });
await page.tab.emulateMedia({ reducedMotion: 'reduce' });
await page.tab.waitForFunction(() => window.names || undefined, undefined, { timeout: 20_000 });
// Names after the command: only those again, and a very tall one is cut off below.
const only = process.argv.slice(2);
const names = (await page.tab.evaluate(() => window.names)).filter((name) => !only.length || only.includes(name));
const list = only.length ? JSON.parse(readFileSync(`${folder}list.json`, 'utf8')).filter(({ name }) => !only.includes(name)) : [];
for (const name of names) {
  const paths = await page.tab.evaluate((name) => window.examplesOf(name), name);
  let best;
  // About a third of them in the dark theme, the same ones every time.
  const isDark = [...name].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) % 10 < 3;
  const tone = await page.tab.evaluate((isDark) => window.dress(isDark), isDark);
  for (const path of paths) {
    try {
      const box = await page.tab.evaluate(([path]) => window.show(path, 460), [path]);
      const [w, h] = [box.right - box.left, only.length ? Math.min(400, box.bottom - box.top) : box.bottom - box.top];
      if (w < 8 || h < 8 || h > 420) continue;
      // The one that shows most, but not a very tall one.
      const score = Math.min(w, 420) * Math.min(h, 260);
      if (!best || score > best.score * 1.15) best = { score, w, h, path, picture: await page.tab.screenshot({ clip: { x: Math.max(0, box.left - 6), y: Math.max(0, box.top - 6), width: w + 12, height: h + 12 }, type: 'png' }) };
    } catch (error) {
      console.log(name, String(error).slice(0, 120));
    }
  }
  if (!best) {
    console.log(`${name}: nothing to see`);
    continue;
  }
  writeFileSync(`${folder}${name}.png`, best.picture);
  list.push({ name, tone, w: Math.round(best.w + 12), h: Math.round(best.h + 12) });
}
writeFileSync(`${folder}list.json`, JSON.stringify(list));
console.log(`${list.length} on the wall`);
await page.close();
