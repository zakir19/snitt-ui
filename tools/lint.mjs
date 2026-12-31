/**
 * The house rules a general linter does not know: tokens only, logical
 * directions, documented props, complete docs data.
 *
 *   node tools/lint.mjs              everything
 *   node tools/lint.mjs button card  some components
 *
 * To break a rule on purpose, end the line with a comment that says why:
 *   // lint-ok: <rule> - <reason>
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readComponentApi } from './lib/component-api.mjs';

const root = fileURLToPath(new URL('../packages/react/src/components/', import.meta.url));
const blocksRoot = fileURLToPath(new URL('../packages/react/src/blocks/', import.meta.url));
const isBlock = process.argv.includes('--block');

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';

/** Checked line by line in component and example source. */
const LINE_RULES = [
  {
    id: 'logical',
    pattern:
      /(?<![\w-])-?(?:ml|mr|pl|pr|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-(?:\[|\(|\d|px|auto)|(?<![\w-])(?:text-left|text-right|float-left|float-right|border-[lr](?![\w])|border-[lr]-|rounded-(?:[lr]|tl|tr|bl|br)(?:-|(?![\w])))|(?<![\w-])-?(?:left|right)-(?:\[|\(|\d|px|full|auto)/,
    say: 'Use logical utilities (ms, me, ps, pe, inset-s, inset-e, text-start, rounded-s, border-e) so right-to-left works.',
  },
  { id: 'dark', pattern: /(?<![\w-])dark:/, say: 'Tokens already change with the mode. Drop the dark: variant.' },
  {
    id: 'raw-color',
    pattern: new RegExp(
      `#(?=[0-9a-fA-F]*[a-fA-F]|\\d{6})[0-9a-fA-F]{3,8}(?![\\w-])(?=['"\`\\s;)])|\\b(?:rgba?|hsla?)\\(|(?<![\\w-])(?:bg|text|border|ring|fill|stroke|from|via|to|outline|shadow|divide|accent|caret|decoration)-(?:(?:${PALETTE})-\\d|white|black)(?![\\w-])`,
    ),
    say: 'Use a colour token such as bg-primary or text-muted-foreground.',
  },
  { id: 'transition-all', pattern: /transition-all|transition:\s*all/, say: 'Name the properties that change.' },
  {
    id: 'outline',
    pattern: /(?<![\w-])(?:focus:|focus-visible:)?outline-(?:none|hidden)(?![\w-])/,
    say: 'Removing the outline hides focus. Use sn-focus, or put the ring on the wrapper and say so with `// lint-ok: outline - <reason>`.',
  },
  { id: 'ellipsis', pattern: />[^<{]*\w\.\.\.|(['"`])[^'"`]*\w\.\.\.\1/, say: 'Use the single character …' },
  { id: 'dash', pattern: /[>'"`][^<>'"`]* — /, say: 'No dashes as connectors in copy. Use a full stop, comma or colon.' },
  { id: 'forward-ref', pattern: /\bforwardRef\b|React\.FC\b/, say: 'React 19 passes ref as a prop. Use a plain function.' },
  {
    id: 'has-any',
    pattern: /(?<![\w-])has-(?:\[[^\s]*?\]|[\w-]+(?:\[[^\]]*\])?)(?:\/[\w-]+)?:\*{1,2}:|:has\((?:[^()]|\([^()]*\))*\)\)?\s*>\s*(?:\*|:not\(|:(?:first|last|nth)-|(?:span|li|td|th|div|svg)\b(?!\s*>))/,
    say: 'After :has() this goes on with “any element”, and then the browser looks at the whole page again whenever something is added to it. Set a variable on the element that has it, or give the child a rare attribute to point at.',
  },
  { id: 'scale-zero', pattern: /(?<![\w-])scale-0(?![\w-])/, say: 'Enter from about 0.92, never from nothing.' },
];

function findLineProblems(file, source) {
  const problems = [];
  source.split('\n').forEach((line, index) => {
    if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) return;
    for (const { id, pattern, say } of LINE_RULES) {
      if (!pattern.test(line) || line.includes(`lint-ok: ${id}`)) continue;
      problems.push(`${file}:${index + 1} [${id}] ${say}\n      ${line.trim().slice(0, 140)}`);
    }
  });
  return problems;
}

const HOOK = /\buse(?:State|Effect|LayoutEffect|EffectEvent|Ref|Reducer|Context|SyncExternalStore|Optimistic|Transition|DeferredValue|ActionState|ImperativeHandle|InsertionEffect)\b|\bcreateContext\b/;

function checkComponent(name) {
  const folder = join(root, name);
  const read = (path) => readFileSync(join(folder, path), 'utf8');
  const has = (path) => existsSync(join(folder, path));
  const at = (path) => `src/components/${name}/${path}`;
  const problems = [];
  const main = `${name}.tsx`;

  // The colour picker's hex and rgb() strings are its data, not styling.
  const isData = (problem) => name === 'color-picker' && problem.includes('[raw-color]');
  const lines = (file, text) => findLineProblems(file, text).filter((problem) => !isData(problem));

  for (const file of [main, `${name}.meta.ts`, `${name}.test.tsx`]) {
    if (!has(file)) problems.push(`${at(file)} is missing`);
  }
  if (!has(main)) return problems;

  const source = read(main);
  problems.push(...lines(at(main), source));
  if (has(`${name}.css`)) problems.push(...lines(at(`${name}.css`), read(`${name}.css`)).filter((problem) => problem.includes('[has-any]')));
  if (HOOK.test(source) && !source.startsWith("'use client'")) {
    problems.push(`${at(main)} [use-client] It uses state, effects or context, so it needs 'use client' on line 1.`);
  }
  if (/^export default/m.test(source)) problems.push(`${at(main)} [default-export] Export components by name.`);
  if (/^\s*(?:return )?\(?<[a-z]/m.test(source) && !source.includes('data-slot')) problems.push(`${at(main)} [slot] Give each part a data-slot attribute.`);
  if (/\.key === 'Enter'/.test(source) && !source.includes('isComposing')) {
    problems.push(`${at(main)} [ime] Enter also confirms text in Japanese, Chinese and Korean. Check isComposing(event) first.`);
  }

  let api;
  try {
    api = readComponentApi(source, main);
  } catch (error) {
    return [...problems, String(error)];
  }
  for (const [part, { description, propsType, props }] of Object.entries(api.parts)) {
    if (!description) problems.push(`${at(main)} [docs] ${part} needs a one-line comment above it.`);
    if (propsType && /^\w+$/.test(propsType) && !source.includes(`export interface ${propsType}`) && propsType !== 'ComponentProps') {
      problems.push(`${at(main)} [props] Export ${propsType} as an interface, so the docs can list its props.`);
    }
    for (const prop of props) {
      // These two mean the same everywhere, so the docs explain them once.
      if (!prop.description && !['className', 'children'].includes(prop.name)) problems.push(`${at(main)} [docs] ${part}: the prop "${prop.name}" has no comment.`);
    }
  }

  // Large components keep helpers beside the main file.
  for (const file of readdirSync(folder).filter((item) => /\.tsx?$/.test(item) && !/\.(?:test|meta)\.tsx?$/.test(item) && item !== main)) {
    const helper = read(file);
    problems.push(...lines(at(file), helper));
    if (HOOK.test(helper) && file.endsWith('.tsx') && !helper.startsWith("'use client'")) {
      problems.push(`${at(file)} [use-client] It uses state, effects or context, so it needs 'use client' on line 1.`);
    }
  }

  if (has(`${name}.meta.ts`)) {
    const meta = read(`${name}.meta.ts`);
    problems.push(...findLineProblems(at(`${name}.meta.ts`), meta).filter((problem) => /\[(?:dash|ellipsis)\]/.test(problem)));
    const parts = /parts:\s*\[([^\]]*)\]/s.exec(meta)?.[1]?.match(/'([^']+)'/g)?.map((part) => part.slice(1, -1)) ?? [];
    for (const part of parts) {
      if (!api.exports.includes(part)) problems.push(`${at(`${name}.meta.ts`)} lists ${part}, which is not exported.`);
    }
    for (const part of Object.keys(api.parts)) {
      if (!parts.includes(part)) problems.push(`${at(`${name}.meta.ts`)} does not list the part ${part}.`);
    }
    const listed = [...meta.matchAll(/\bid:\s*'([^']+)'/g)].map((match) => match[1]);
    const files = has('examples') ? readdirSync(join(folder, 'examples')).map((file) => file.replace(/\.tsx$/, '')) : [];
    for (const id of listed) if (!files.includes(id)) problems.push(`${at('examples')}/${id}.tsx is listed but missing.`);
    for (const id of files) if (!listed.includes(id)) problems.push(`${at('examples')}/${id}.tsx is not listed in the meta file.`);
    const related = /related:\s*\[([^\]]*)\]/s.exec(meta)?.[1]?.match(/'([^']+)'/g) ?? [];
    if (process.argv.includes('--links')) {
      for (const link of related.map((item) => item.slice(1, -1))) {
        if (!existsSync(join(root, link))) problems.push(`${at(`${name}.meta.ts`)} links to "${link}", which does not exist.`);
      }
    }
    for (const id of files) {
      const path = `examples/${id}.tsx`;
      const example = read(path);
      problems.push(...lines(at(path), example));
      if (!/^export default function/m.test(example)) problems.push(`${at(path)} needs "export default function Name()".`);
      if (/from '\.\.?\//.test(example)) problems.push(`${at(path)} imports a relative path. Import from @snitt-ui/react/… like a user would.`);
    }
  }
  return problems;
}

/** Blocks are one screen each, with a default export and docs data. */
function checkBlock(name) {
  const folder = join(blocksRoot, name);
  const at = (file) => `src/blocks/${name}/${file}`;
  const files = existsSync(folder) ? readdirSync(folder) : [];
  const problems = [`${name}.tsx`, `${name}.meta.ts`, `${name}.test.tsx`].filter((file) => !files.includes(file)).map((file) => `${at(file)} is missing`);
  for (const file of files.filter((item) => item.endsWith('.tsx') && !item.endsWith('.test.tsx'))) {
    const source = readFileSync(join(folder, file), 'utf8');
    problems.push(...findLineProblems(at(file), source));
    if (HOOK.test(source) && !source.startsWith("'use client'")) problems.push(`${at(file)} [use-client] It uses state, effects or context, so it needs 'use client' on line 1.`);
    if (/from '\.\.\//.test(source)) problems.push(`${at(file)} imports from outside its folder. Import from @snitt-ui/react/… like a user would.`);
    if (file === `${name}.tsx` && !/^export default function/m.test(source)) problems.push(`${at(file)} needs "export default function Name()".`);
  }
  return problems;
}

const wanted = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const names = wanted.length
  ? wanted
  : readdirSync(isBlock ? blocksRoot : root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);

const problems = names.flatMap((name) => {
  if (isBlock) return checkBlock(name);
  return existsSync(join(root, name)) ? checkComponent(name) : [`There is no component called "${name}".`];
});
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} house rule ${problems.length === 1 ? 'problem' : 'problems'}`);
  process.exit(1);
}
const kind = isBlock ? 'block' : 'component';
console.log(`House rules: ${names.length} ${names.length === 1 ? kind : `${kind}s`} clean`);
