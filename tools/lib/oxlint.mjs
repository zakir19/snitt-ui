import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

/** What the linter says about these files or folders, one line each. Empty when it has nothing to say. */
export function oxlint(paths) {
  const { stdout, stderr, error } = spawnSync(process.execPath, [join(root, 'node_modules/oxlint/bin/oxlint'), '--format', 'unix', ...paths], { cwd: root, encoding: 'utf8' });
  if (error) return String(error);
  return `${stdout}${stderr}`
    .split(/\r?\n/)
    .filter((line) => /:\d+:\d+:/.test(line))
    .join('\n');
}
