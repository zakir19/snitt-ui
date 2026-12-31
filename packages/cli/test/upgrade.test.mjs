import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { status, upgrade } from '../src/commands.mjs';

const lines = (...body) => `${body.join('\n')}\n`;
const source = (version, hash, body) =>
  lines(
    "'use client';",
    `// snitt button ${version} ${hash}. Keep this line: \`npx @snitt-ui/cli upgrade\` reads it.`,
    '',
    "import { cn } from '@/registry/snitt/lib/utils';",
    "import { Spinner } from '@/registry/snitt/ui/spinner';",
    "import { motion } from '@/registry/snitt/lib/motion';",
    '',
    ...body,
  );

const OLD = source('0.1.0', 'aaaaaaaaaa', ["const height = 'h-9';", '', '', '', "const press = 'scale-95';", '', 'export { height, press, cn, Spinner, motion };']);
const NEW = source('0.2.0', 'bbbbbbbbbb', ["const height = 'h-9';", '', '', '', "const press = 'sn-press';", '', 'export { height, press, cn, Spinner, motion };']);

const item = (version, hash, content) => ({
  name: 'button',
  meta: { version, hash },
  dependencies: ['@base-ui/react@^1.10.0'],
  registryDependencies: ['@snitt-ui/core', '@snitt-ui/spinner'],
  files: [{ content }],
});

const registry = {
  latest: async (name) => {
    if (name === 'core') return { name, dependencies: ['@snitt-ui/tailwind@^0.2.0'] };
    return name === 'button' ? item('0.2.0', 'bbbbbbbbbb', NEW) : undefined;
  },
  at: async (name, version) => (name === 'button' && version === '0.1.0' ? item(version, 'aaaaaaaaaa', OLD) : undefined),
};

let cwd;
let file;
let printed;
const context = (extra = {}) => ({ cwd, registry, names: [], dryRun: false, print: (line) => printed.push(line), ...extra });
const copied = (content) => content.replaceAll('@/registry/snitt/ui/', '~/ui/').replaceAll('@/registry/snitt/lib/', '~/lib/');

beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), 'snitt-test-'));
  printed = [];
  file = join(cwd, 'app/ui/button.tsx');
  mkdirSync(join(cwd, 'app/ui'), { recursive: true });
  writeFileSync(join(cwd, 'components.json'), JSON.stringify({ aliases: { components: '~/components', ui: '~/ui', utils: '~/lib/utils' } }));
  writeFileSync(file, copied(OLD));
});

describe('upgrade', () => {
  it('replaces a file nobody touched', async () => {
    assert.equal(await upgrade(context()), 0);
    assert.equal(readFileSync(file, 'utf8'), copied(NEW));
    assert.match(printed.join('\n'), /0\.1\.0 → 0\.2\.0, updated/);
  });

  it('names the packages to update, with the shared styles among them', async () => {
    await upgrade(context());
    assert.match(printed.join('\n'), /@base-ui\/react@\^1\.10\.0 @snitt-ui\/tailwind@\^0\.2\.0/);
  });

  it('keeps your change and brings in ours', async () => {
    writeFileSync(file, copied(OLD).replace('h-9', 'h-12'));
    assert.equal(await upgrade(context()), 0);
    const result = readFileSync(file, 'utf8');
    assert.match(result, /h-12/);
    assert.match(result, /sn-press/);
    assert.match(result, /snitt button 0\.2\.0 bbbbbbbbbb/);
    assert.doesNotMatch(result, /<<<<<<</);
  });

  it('marks the lines both sides changed, and says so', async () => {
    writeFileSync(file, copied(OLD).replace('scale-95', 'scale-90'));
    assert.equal(await upgrade(context()), 1);
    const result = readFileSync(file, 'utf8');
    assert.match(result, /<<<<<<< yours\nconst press = 'scale-90';/);
    assert.match(result, /const press = 'sn-press';\n>>>>>>> snitt 0\.2\.0/);
  });

  it('keeps Windows line endings', async () => {
    writeFileSync(file, copied(OLD).replaceAll('\n', '\r\n'));
    await upgrade(context());
    const result = readFileSync(file, 'utf8');
    assert.equal(result, copied(NEW).replaceAll('\n', '\r\n'));
  });

  // Whether the shadcn CLI removes that line for `rsc: false` differs between its versions, so the copy itself decides.
  for (const [what, first] of [
    ['still there', (text) => text],
    ['removed', (text) => text.replace("'use client';\n", '')],
  ]) {
    it(`replaces an untouched file in a project without server components, with 'use client' ${what}`, async () => {
      writeFileSync(join(cwd, 'components.json'), JSON.stringify({ rsc: false, aliases: { components: '~/components', ui: '~/ui', utils: '~/lib/utils' } }));
      writeFileSync(file, first(copied(OLD)));
      assert.equal(await status(context()), 0);
      assert.doesNotMatch(printed.join('\n'), /edited by you/);
      await upgrade(context());
      assert.equal(readFileSync(file, 'utf8'), first(copied(NEW)));
      assert.match(printed.join('\n'), /0\.1\.0 → 0\.2\.0, updated/);
    });
  }

  it('writes nothing on a dry run', async () => {
    await upgrade(context({ dryRun: true }));
    assert.equal(readFileSync(file, 'utf8'), copied(OLD));
  });

  it('mentions components the new version needs', async () => {
    await upgrade(context());
    assert.match(printed.join('\n'), /npx shadcn@latest add @snitt-ui\/spinner/);
  });

  it('explains when a name is not there', async () => {
    await assert.rejects(upgrade(context({ names: ['dialog'] })), /"dialog" was not found/);
  });
});

describe('components with several files', () => {
  const part = (version, hash, body) => lines(`// snitt button/icons ${version} ${hash}. Keep this line: \`npx @snitt-ui/cli upgrade\` reads it.`, body);
  const both = {
    latest: async () => ({ ...item('0.2.0', 'bbbbbbbbbb', NEW), files: [{ content: NEW }, { content: part('0.2.0', 'dddddddddd', 'export const size = 5;') }] }),
    at: async () => ({ ...item('0.1.0', 'aaaaaaaaaa', OLD), files: [{ content: OLD }, { content: part('0.1.0', 'cccccccccc', 'export const size = 4;') }] }),
  };

  it('upgrades each of them', async () => {
    mkdirSync(join(cwd, 'app/ui/button'));
    const icons = join(cwd, 'app/ui/button/icons.ts');
    writeFileSync(icons, part('0.1.0', 'cccccccccc', 'export const size = 4;'));
    assert.equal(await upgrade(context({ registry: both, names: ['button'] })), 0);
    assert.match(readFileSync(icons, 'utf8'), /size = 5/);
    assert.equal(readFileSync(file, 'utf8'), copied(NEW));
  });

  it('says so when a new version has a file you do not have', async () => {
    await upgrade(context({ registry: both }));
    assert.match(printed.join('\n'), /npx shadcn@latest add .*@snitt-ui\/button/);
  });
});

describe('status', () => {
  it('lists what is outdated and what was edited', async () => {
    writeFileSync(file, copied(OLD).replace('h-9', 'h-12'));
    await status(context());
    assert.match(printed[0], /^button {2}0\.1\.0 → 0\.2\.0, edited by you$/);
  });

  it('asks for a project with components.json', async () => {
    await assert.rejects(status(context({ cwd: tmpdir() })), /components\.json/);
  });
});
