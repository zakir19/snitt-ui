/**
 * Everything one component has to pass: house rules, types, tests.
 *
 *   pnpm check button
 *   pnpm check select combobox
 *   pnpm check --block sign-in
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { oxlint } from './lib/oxlint.mjs';
import { request } from './workbench-client.mjs';

const isBlock = process.argv.includes('--block');
const names = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
if (!names.length) {
  console.error('Usage: pnpm check <component> [more…]');
  process.exit(1);
}
let failed = false;

const lint = spawnSync(process.execPath, [fileURLToPath(new URL('lint.mjs', import.meta.url)), ...(isBlock ? ['--block'] : []), ...names], { encoding: 'utf8' });
console.log(`${lint.stdout}${lint.stderr}`.trim());
failed ||= lint.status !== 0;
const folders = names.map((name) => `packages/react/src/${isBlock ? 'blocks' : 'components'}/${name}`);
const code = oxlint(folders);
if (code) console.log(`Lint:\n${code}`);
failed ||= Boolean(code);

// Both run at the same time, in lines of their own.
const testing = request('/test', { components: isBlock ? names.map((name) => `blocks/${name}`) : names });
const types = await request('/types');
const typeLines = types.output.split(/\r?\n/).filter(Boolean);
const mine = [];
let keep = false;
for (const line of typeLines) {
  if (!line.startsWith(' ')) keep = names.some((name) => line.includes(`${isBlock ? 'blocks' : 'components'}/${name}/`));
  if (keep) mine.push(line);
}
if (types.ok) console.log('Types: clean');
else if (mine.length) {
  failed = true;
  console.log(`Types:\n${mine.slice(0, 60).join('\n')}`);
} else console.log(`Types: clean here (${typeLines.filter((line) => line.includes('error')).length} errors in other files)`);

const { tests, problems } = await testing;
const broken = tests.filter((test) => test.state === 'failed');
console.log(`Tests: ${tests.filter((test) => test.state === 'passed').length} passed, ${broken.length} failed`);
for (const problem of problems) console.log(`\n${problem}`);
for (const { name, errors } of broken.slice(0, 12)) {
  console.log(`\nFAIL ${name}\n${errors.map((error) => error.split('\n').slice(0, 30).join('\n')).join('\n')}`);
}
if (broken.length > 12) console.log(`\n…and ${broken.length - 12} more failures`);
failed ||= broken.length > 0 || problems.length > 0;
// Calling process.exit() with a socket still closing crashes Node on Windows.
process.exitCode = failed ? 1 : 0;
