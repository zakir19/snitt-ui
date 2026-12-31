/** Reads pieces from disk: the list, their data, the house rules and how alike they are. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'oxc-parser';
import { readComponentApi } from './component-api.mjs';
import { tidy } from './tidy.mjs';

export const src = fileURLToPath(new URL('../../packages/pieces/src/', import.meta.url));

export function listPieces() {
  return readdirSync(src, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'kit')
    .flatMap(({ name }) =>
      readdirSync(join(src, name))
        .filter((file) => file.endsWith('.tsx') && !file.endsWith('.demo.tsx'))
        .map((file) => `${name}/${file.slice(0, -4)}`),
    )
    .sort();
}

/** Turns an object written in the source into a value. Only plain data is allowed. */
function valueOf(node) {
  if (!node) return undefined;
  if (node.type === 'Literal') return node.value;
  if (node.type === 'TemplateLiteral' && !node.expressions.length) return node.quasis[0].value.cooked;
  if (node.type === 'UnaryExpression' && node.operator === '-') return -valueOf(node.argument);
  if (node.type === 'ArrayExpression') return node.elements.map(valueOf);
  if (node.type === 'ObjectExpression') return Object.fromEntries(node.properties.map(({ key, value }) => [key.name ?? key.value, valueOf(value)]));
  if (node.type === 'TSAsExpression' || node.type === 'TSSatisfiesExpression') return valueOf(node.expression);
  throw new Error(`meta has to be plain data, but holds a ${node.type}`);
}

/** The `meta` of a demo file, without running it. */
export function readMeta(name) {
  const file = `${name}.demo.tsx`;
  const { program, errors } = parseSync(file, readFileSync(join(src, file), 'utf8'));
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
  for (const node of program.body) {
    const [found] = node.type === 'ExportNamedDeclaration' ? (node.declaration?.declarations ?? []) : [];
    if (found?.id.name === 'meta') return valueOf(found.init);
  }
  throw new Error(`${file} has no "export const meta"`);
}

const PLAYS = ['load', 'loop', 'hover', 'press', 'click', 'scroll', 'pointer', 'type', 'drag'];
const pascal = (name) => name.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('');
const HOOK = /\buse(?:State|Effect|LayoutEffect|EffectEvent|Ref|Reducer|Context|SyncExternalStore|Optimistic|Transition|DeferredValue|Frame|Pointer|Seen|Size|Tween|Hold|ScrollProgress|ReducedMotion)\b|\bcreateContext\b/;

/** Everything a piece passes to <Style>, wherever it is written. */
function stylesOf(file, source) {
  const { program, errors } = parseSync(file, source);
  if (errors.length) return [];
  const texts = new Map();
  const used = [];
  const walk = (node, styled) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach((item) => walk(item, styled));
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier') texts.set(node.id.name, node.init);
    if (node.type === 'JSXElement' && node.openingElement.name.name === 'Style') return walk(node.children, true);
    if (styled && node.type === 'TemplateLiteral') used.push(node);
    if (styled && node.type === 'Identifier') used.push(node.name);
    for (const [key, value] of Object.entries(node)) if (key !== 'type' && typeof value === 'object') walk(value, styled);
  };
  walk(program.body, false);
  const read = (item, depth = 0) => {
    const node = typeof item === 'string' ? texts.get(item) : item;
    if (!node || depth > 3) return [];
    if (node.type === 'TemplateLiteral') return [node.quasis.map(({ value }) => value.cooked ?? '').join('0'), ...node.expressions.flatMap((part) => (part.type === 'Identifier' ? read(part.name, depth + 1) : []))];
    if (node.type === 'Literal' && typeof node.value === 'string') return [node.value];
    // Built up by a call, such as rows.map(…).join(''): take the texts inside.
    const inside = [];
    const look = (part) => {
      if (!part || typeof part !== 'object') return;
      if (Array.isArray(part)) return part.forEach(look);
      if (part.type === 'TemplateLiteral') inside.push(...read(part, depth + 1));
      else Object.values(part).forEach(look);
    };
    look(node);
    return inside;
  };
  return used.flatMap((item) => read(item)).filter((text) => text.includes('{'));
}

const STEPS = /^(?:click|tap|hover|leave|down|up|drag|pull|move|press|focus|type|scroll|wait)(?::|$)/;

/** Rules a script can judge. The rest is for eyes. */
export function lintPiece(name) {
  const problems = [];
  const say = (rule, text) => problems.push(`[${rule}] ${text}`);
  const [, id] = name.split('/');
  const main = join(src, `${name}.tsx`);
  const demo = join(src, `${name}.demo.tsx`);
  if (!existsSync(main)) say('missing', `src/${name}.tsx`);
  if (!existsSync(demo)) say('missing', `src/${name}.demo.tsx`);
  if (problems.length) return problems;
  const source = readFileSync(main, 'utf8');
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  if (!new RegExp(`export function ${pascal(id)}\\b`).test(source)) say('name', `Export a function called ${pascal(id)}.`);
  if (/^export default/m.test(source)) say('name', 'Only the demo has a default export.');
  if (!/\/\*\*[\s\S]*?\*\/\s*export function/.test(source)) say('docs', 'Say in one comment above the component what it does.');
  const props = new RegExp(`export interface ${pascal(id)}Props[^{]*\\{([\\s\\S]*?)\\n\\}`).exec(source);
  if (!props) say('props', `Export an interface ${pascal(id)}Props.`);
  else {
    const lines = props[1].split('\n');
    lines.forEach((line, index) => {
      const prop = /^ {2}(?:readonly )?['"]?([\w-]+)['"]?\??:/.exec(line)?.[1];
      if (prop && !['children', 'className'].includes(prop) && !/\*\/\s*$/.test(lines[index - 1] ?? '')) say('docs', `The prop ${prop} has no comment.`);
    });
  }
  if (!/\.\.\.props/.test(code) && !/\.\.\.rest/.test(code)) say('props', 'Spread the remaining props on the root, so people can add an id, a class or a handler.');
  if (HOOK.test(code) && !source.startsWith("'use client'")) say('client', "It uses hooks, so it needs 'use client' on line 1.");
  if (!HOOK.test(code) && !/on[A-Z]\w+=|<Canvas|<Shader|<Chart/.test(code) && source.startsWith("'use client'")) say('client', "Nothing here needs the browser. Drop 'use client', so it renders on the server.");
  if (/\b(?:requestAnimationFrame|setInterval)\(/.test(code) && !source.includes('lint-ok: frames')) say('frames', 'Use useFrame, Canvas or Shader from the kit. They stop off screen and with reduced motion.');
  if (/Math\.random\(|Date\.now\(|new Date\(\)/.test(code) && !source.includes('lint-ok: chance')) say('hydration', 'Server and browser would disagree. Use createRandom(seed), or read the time in an effect.');
  for (const [, from] of code.matchAll(/from '([^']+)'/g)) {
    if (from !== 'react' && from !== 'react-dom' && !/^\.\.\/kit\/[\w-]+\.tsx?$/.test(from)) say('import', `"${from}". A piece only uses react and ../kit/.`);
  }
  if (/dangerouslySetInnerHTML|\beval\(|new Function\(/.test(code)) say('safety', 'Not allowed here.');
  if (/https?:\/\/(?!www\.w3\.org)/.test(code)) say('network', 'A piece never loads anything from the network.');
  if (/(?:transition|animation)[^;}`]*?(?:\d|\))m?s\s+var\(--sp-(?:press|move|pop|settle|loose)\)/.test(code)) say('spring', 'A spring already holds its time. Write a delay after it, not a time before it: the browser would drop the whole line.');
  if (/cursor:\s*none/.test(code)) say('cursor', 'Never hide the pointer. People set its size and colour for a reason.');
  if (/transition:\s*all|transition-property:\s*all/.test(code)) say('transition', 'Name the properties that change.');
  if (/outline:\s*(?:none|0)\b/.test(code) && !/:focus-visible/.test(code)) say('focus', 'Removing the outline hides where the keyboard is.');
  if (/\bms\s*(?:linear|ease)?\s*infinite/.test(code) || /infinite/.test(code) || /@keyframes|transition:|transition-/.test(code)) {
    if (!/prefers-reduced-motion/.test(code)) say('reduced', 'It has transitions or animations and nothing for people who asked for less motion.');
  }
  // Class names and keyframes are global, so they carry the name of the piece.
  const css = [...code.matchAll(/<Style name="([^"]+)"/g)].map((match) => match[1]);
  for (const own of css) if (own !== id) say('style', `<Style name="${own}"> should be "${id}".`);
  for (const [, frames] of code.matchAll(/@keyframes\s+([\w-]+)/g)) if (!frames.startsWith(`sp-${id}`)) say('style', `Call the keyframes ${frames} sp-${id}-….`);
  for (const [, property] of code.matchAll(/@property\s+--([\w-]+)/g)) if (!property.startsWith(`sp-${id}`)) say('style', `Call the property --${property} --sp-${id}-….`);
  for (const block of stylesOf(`${id}.tsx`, source)) {
    for (const [, name_] of block.matchAll(/(?<=^|[\s,>+~(}])\.([a-z][\w-]*)/gm)) {
      if (!name_.startsWith(`sp-${id}`) && !/^sp(?:$|-(?:sr|word|letter|chart|chart-tip|chart-plot|chart-range|axis|grid|base|key)$)/.test(name_)) say('style', `The class .${name_} should start with sp-${id}.`);
    }
    if (/(?<![\w-])(?:margin|padding|border|inset)-(?:left|right)\s*:|text-align:\s*(?:left|right)|(?<![\w-])(?:left|right)\s*:\s*(?!50%|auto)/.test(block) && !source.includes('lint-ok: physical')) {
      say('direction', 'Use inset-inline-start, margin-inline and friends, so it also works right to left. When a side really is a side, add the comment: lint-ok: physical - <reason>');
    }
  }
  if (/\bfont-size:\s*(?:[0-9]|10|11)px/.test(code)) say('small', 'Text under 12px is hard to read.');

  let meta;
  try {
    meta = readMeta(name);
  } catch (error) {
    say('meta', error.message);
    return problems;
  }
  for (const field of ['title', 'summary', 'play', 'mood', 'tags']) if (!meta[field]) say('meta', `meta.${field} is missing.`);
  if (meta.play && !PLAYS.includes(meta.play)) say('meta', `play has to be one of ${PLAYS.join(', ')}.`);
  for (const step of meta.film ?? []) if (!STEPS.test(step)) say('meta', `The film does not know the step "${step}". See the top of tools/pieces.mjs.`);
  if (meta.tags && (meta.tags.length < 3 || meta.tags.length > 6)) say('meta', 'Three to six tags.');
  if (meta.summary && (meta.summary.length > 170 || !/[.]$/.test(meta.summary))) say('meta', 'The summary is one sentence with a full stop, 170 characters at most.');
  if (/ — | – |!|\.\.\./.test(`${meta.summary} ${meta.title}`)) say('meta', 'No dashes between clauses, exclamation marks or three dots.');
  if (/\b(?:stunning|beautiful|amazing|seamless|powerful|elegant|modern|sleek|mesmerizing|captivating)\b/i.test(meta.summary ?? '')) say('meta', 'Say what happens, not how good it is.');
  if ((meta.height ?? 280) < 120 || (meta.height ?? 280) > 560) say('meta', 'height goes from 120 to 560.');
  const written = readFileSync(demo, 'utf8');
  if (!/export default function \w*\(/.test(written)) say('demo', 'export default function Demo().');
  for (const control of Object.keys(meta.controls ?? {})) if (!new RegExp(`export default function \\w*\\(\\{[^}]*\\b${control}\\b`, 's').test(written)) say('demo', `The control "${control}" is not a prop of the demo.`);
  if (/lorem|ipsum|John Doe|Jane Doe|Acme/i.test(written)) say('demo', 'Use real content.');
  return problems;
}

/** Words of the code without names, texts and numbers, in rows of five. Two pieces with the same rows are the same piece in another colour. */
function fingerprint(name) {
  const [, id] = name.split('/');
  const source = readFileSync(join(src, `${name}.tsx`), 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    .replace(/^import.*$/gm, '')
    .replaceAll(id, 'x')
    .replaceAll(pascal(id), 'X');
  const words = source.match(/[A-Za-z_][\w-]*|[{}()<>=+*/;:.,?&|-]/g) ?? [];
  const rows = new Set();
  for (let index = 0; index + 5 <= words.length; index += 1) rows.add(words.slice(index, index + 5).join(' '));
  return rows;
}

/** Pairs that share more than `limit` of the smaller one. */
export function findAlike(only = [], limit = 0.62) {
  const all = listPieces().map((name) => ({ name, rows: fingerprint(name) }));
  // Rows every piece has say nothing.
  const count = new Map();
  for (const { rows } of all) for (const row of rows) count.set(row, (count.get(row) ?? 0) + 1);
  const common = Math.max(4, all.length * 0.03);
  for (const item of all) item.rows = new Set([...item.rows].filter((row) => count.get(row) <= common));
  const pairs = [];
  all.forEach((a, index) => {
    for (const b of all.slice(index + 1)) {
      if (only.length && !only.includes(a.name) && !only.includes(b.name)) continue;
      const [small, large] = a.rows.size < b.rows.size ? [a, b] : [b, a];
      if (small.rows.size < 12) continue;
      let shared = 0;
      for (const row of small.rows) if (large.rows.has(row)) shared += 1;
      const share = shared / small.rows.size;
      if (share > limit) pairs.push({ a: a.name, b: b.name, share });
    }
  });
  return pairs.sort((one, two) => two.share - one.share);
}

const read = (path) => readFileSync(join(src, path), 'utf8');

/** Files of the kit a file needs, following imports all the way down. */
export function kitOf(path, seen = new Set()) {
  for (const [, file] of read(path).matchAll(/from '(?:\.\.\/kit|\.)\/([\w-]+\.tsx?)'/g)) {
    if (seen.has(file) || !existsSync(join(src, 'kit', file))) continue;
    seen.add(file);
    kitOf(`kit/${file}`, seen);
  }
  return seen;
}

/** Everything the website, the registry and llms.txt say about one piece. */
export function readPiece(id) {
  const [category, name] = id.split('/');
  const source = read(`${id}.tsx`);
  const meta = readMeta(id);
  const { parts } = readComponentApi(source, `${name}.tsx`);
  const direct = [...source.matchAll(/from '\.\.\/kit\/([\w-]+)\.tsx?'/g)].map((match) => match[1]);
  return {
    id,
    category,
    name,
    component: pascal(name),
    height: 280,
    bleed: false,
    controls: {},
    ...meta,
    parts: Object.entries(parts).map(([part, api]) => {
      // Defaults are written where they are used: function InkDrop({ size = 12, … }).
      const signature = new RegExp(`function ${part}\\(\\{([\\s\\S]*?)\\}: `).exec(source)?.[1] ?? '';
      const defaults = Object.fromEntries([...signature.matchAll(/([\w$]+)(?::\s*\w+)? = ('[^']*'|-?[\d.]+|true|false)/g)].map((match) => [match[1], match[2]]));
      return { name: part, ...api, props: api.props.map((prop) => ({ ...prop, default: prop.default ?? defaults[prop.name] })) };
    }),
    /** What draws it: people with old phones and people with strict budgets both want to know. */
    draws: direct.includes('shader') ? 'shader' : direct.includes('canvas') ? 'canvas' : direct.includes('chart') ? 'chart' : 'css',
    kit: [...kitOf(`${id}.tsx`)].sort(),
    isClient: source.startsWith("'use client'"),
    code: tidy(source).trim(),
    demo: tidy(read(`${id}.demo.tsx`)).trim(),
  };
}

/** The demo as someone would write it in an app: without the data for our gallery. */
export function asExample({ id, demo }) {
  const { program } = parseSync('demo.tsx', demo);
  const meta = program.body.find((node) => node.type === 'ExportNamedDeclaration' && node.declaration?.declarations?.[0]?.id.name === 'meta');
  return `${demo.slice(0, meta.start)}${demo.slice(meta.end)}`
    .replace(/^import type \{ PieceMeta \} from '[^']+';\n/m, '')
    .replace(/from '\.\/([\w-]+)\.tsx'/g, `from '@snitt-ui/pieces/${id.split('/')[0]}/$1'`)
    .replace(/from '\.\.\/kit\/([\w-]+)\.tsx?'/g, "from '@snitt-ui/pieces/kit/$1'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Writes a piece that already follows the rules, to fill in. */
export function createPiece(id) {
  const [category, name] = id.split('/');
  if (!name || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) throw new Error('Name it like text/ink-drop.');
  if (!existsSync(join(src, category))) throw new Error(`There is no category "${category}".`);
  const files = [`${id}.tsx`, `${id}.demo.tsx`];
  for (const file of files) if (existsSync(join(src, file))) throw new Error(`${file} is already there.`);
  const component = pascal(name);
  const title = `${name[0].toUpperCase()}${name.slice(1)}`.replaceAll('-', ' ');
  writeFileSync(
    join(src, files[0]),
    `import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `+'`'+`
.sp-${name}{display:inline-block;transition:translate var(--sp-move)}
.sp-${name}:hover{translate:0 -4px}
@media (prefers-reduced-motion:reduce){.sp-${name}{transition:none}}
`+'`'+`;

export interface ${component}Props extends ComponentProps<'div'> {
  /** What it shows. */
  children: ReactNode;
}

/** Say here what you see happen, and what makes it happen. */
export function ${component}({ children, className, ...props }: ${component}Props) {
  return (
    <>
      <Style name="${name}">{css}</Style>
      <div {...props} className={classes('sp sp-${name}', className)}>
        {children}
      </div>
    </>
  );
}
`,
  );
  writeFileSync(
    join(src, files[1]),
    `import type { PieceMeta } from '../kit/meta.ts';
import { ${component} } from './${name}.tsx';

export const meta: PieceMeta = {
  title: '${title}',
  summary: 'One sentence that says what you see happen, and what makes it happen.',
  play: 'hover',
  mood: 'quiet',
  tags: ['three', 'to', 'six', 'words'],
};

export default function Demo() {
  return <${component}>Pack the order</${component}>;
}
`,
  );
  return files.map((file) => join(src, file));
}
