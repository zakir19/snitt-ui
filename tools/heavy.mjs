/**
 * Runs one heavy command, such as a build, politely: at low priority, when
 * there is room, and never next to the tests or checks of a workbench.
 *
 *   node tools/heavy.mjs --needs 1500 pnpm --filter docs build
 */
import { spawn } from 'node:child_process';
import { freeMegabytes, heavy, stepBack, waitForRoom } from './lib/gentle.mjs';

const words = process.argv.slice(2);
const needs = words[0] === '--needs' ? Number(words.splice(0, 2)[1]) : 1200;
if (!words.length) {
  console.error('Usage: node tools/heavy.mjs [--needs <megabytes>] <command>');
  process.exit(1);
}
stepBack();
const label = words.join(' ');
process.exitCode = await heavy(async () => {
  await waitForRoom(needs, { label });
  const from = performance.now();
  let least = freeMegabytes();
  const watch = setInterval(() => (least = Math.min(least, freeMegabytes())), 500);
  const code = await new Promise((resolve) => {
    const child = spawn(label, { stdio: 'inherit', shell: true });
    child.on('close', resolve);
    child.on('error', () => resolve(1));
  });
  clearInterval(watch);
  console.log(`${label}: ${((performance.now() - from) / 1000).toFixed(0)}s, at least ${least} MB stayed free`);
  return code ?? 1;
});
