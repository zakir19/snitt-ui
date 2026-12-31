import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UserError } from './project.mjs';

/** Line endings and a formatter's trailing newline are not changes worth keeping apart. */
export const normalise = (text) => text.replace(/\r\n/g, '\n').trimEnd();

/**
 * Brings what changed between `base` and `theirs` into `ours`. Where both sides
 * changed the same lines, both versions are left in the file between markers.
 */
export function mergeThreeWay({ ours, base, theirs, labels }) {
  const folder = mkdtempSync(join(tmpdir(), 'snitt-'));
  try {
    const files = Object.entries({ ours, base, theirs }).map(([name, content]) => {
      const file = join(folder, name);
      writeFileSync(file, `${normalise(content)}\n`);
      return file;
    });
    const names = labels.flatMap((label) => ['-L', label]);
    const result = spawnSync('git', ['merge-file', '-p', '--diff3', ...names, ...files], { encoding: 'utf8' });
    if (result.error) throw new UserError('Merging needs git. Install it and try again.');
    if (result.status === null || result.status < 0 || result.status > 127) throw new UserError(result.stderr.trim() || 'git could not merge the file.');
    return { content: result.stdout, conflicts: result.status };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
