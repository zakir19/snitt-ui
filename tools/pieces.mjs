/**
 * Everything you do with pieces, from the command line.
 *
 *   node tools/pieces.mjs check text/ink-rise [more…]   rules, types and a real browser
 *   node tools/pieces.mjs film text/ink-rise [more…]    how they move, five frames in light and one in dark
 *   node tools/pieces.mjs lint [text/ink-rise…]         only the rules, instant
 *   node tools/pieces.mjs same [text/ink-rise…]         pieces whose code is too much alike
 *   node tools/pieces.mjs list [text]                   what exists
 *   node tools/pieces.mjs new text/ink-rise             writes the two files to start from
 *
 * Film also takes --rtl, --width 640, --at 200,900,2500 for moments of your own
 * (milliseconds after the start, or after the last step), and steps of your own:
 *   --do "click:Send" --do wait:1500 --do "click:Undo"
 *   --do drag:200,0    --do "drag:0,80:Volume"    --do pull:120,0 (does not let go)
 *   --do down:Delete --do wait:900 --do up        --do hover:Map --do leave
 *   --do tap:Send (a finger)   --do move:0.5,0.2   --do press:ArrowRight   --do type:Maja
 * A name can also be css=.sp-my-part. Steps that always belong to a piece go in `film` in its meta.
 */
import { existsSync } from 'node:fs';
import { request as send } from 'node:http';
import { oxlint } from './lib/oxlint.mjs';
import { createPiece, findAlike, lintPiece, listPieces, src } from './lib/pieces.mjs';

function ask(path, body, tries = 0) {
  return new Promise((resolve, reject) => {
    const call = send({ host: '127.0.0.1', port: 4881, path, method: 'POST' }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => (text += chunk));
      response.on('end', () => {
        const result = JSON.parse(text);
        if (response.statusCode === 200) resolve(result);
        else reject(new Error(result.error));
      });
    });
    call.on('error', (error) => {
      if (!['ECONNREFUSED', 'ECONNRESET'].includes(error.code)) reject(error);
      else if (tries > 90) reject(new Error('The pieces workbench is not running. Start it with: pnpm pieces'));
      // It may be restarting, or waiting for memory.
      else setTimeout(() => ask(path, body, tries + 1).then(resolve, reject), 2000);
    });
    call.end(JSON.stringify(body));
  });
}

const [command, ...rest] = process.argv.slice(2);
const names = rest.filter((item, index) => !item.startsWith('--') && !['--width', '--at', '--do'].includes(rest[index - 1])).map((name) => name.replace(/^.*src[\\/]|\.tsx$|\.demo\.tsx$/g, '').replaceAll('\\', '/'));
const option = (name) => (rest.includes(name) ? (rest[rest.indexOf(name) + 1] ?? true) : undefined);

const steps = rest.filter((_, index) => rest[index - 1] === '--do');
const aimless = steps.find((step) => /^(?:click|tap|hover|focus|down)$/.test(step));
if (aimless) console.log(`"${aimless}" goes to the first control in the piece. Name another with "${aimless}:the name on it" or "${aimless}:css=.sp-…".`);

const print = (groups) => {
  let count = 0;
  for (const [name, problems] of groups) {
    const real = problems.filter((problem) => !problem.startsWith('(note)'));
    count += real.length;
    if (problems.length) console.log(`${real.length ? '✗' : '✓'} ${name}\n${problems.map((problem) => `    ${problem}`).join('\n')}`);
  }
  return count;
};

if (command === 'new') {
  for (const name of names) console.log(createPiece(name).join('\n'));
} else if (command === 'list') {
  const all = listPieces().filter((name) => !names.length || names.some((prefix) => name.startsWith(`${prefix}/`)));
  console.log(`${all.join('\n')}\n${all.length} pieces`);
} else if (command === 'lint' || command === 'check') {
  // --shard=2/4 takes every fourth piece, for several machines at once.
  const [, part, of] = /--shard=(\d+)\/(\d+)/.exec(rest.join(' ')) ?? [];
  const wanted = (names.length ? names : listPieces()).filter((_, index) => !of || index % Number(of) === Number(part) - 1);
  const rules = wanted.map((name) => [name, lintPiece(name)]);
  let bad = print(rules);
  const code = oxlint(names.length ? wanted.filter((name) => existsSync(`${src}${name}.tsx`)).flatMap((name) => [`${src}${name}.tsx`, `${src}${name}.demo.tsx`]) : [src]);
  if (code) console.log(code);
  bad += code ? code.split('\n').length : 0;
  if (command === 'check') {
    // Something the rules already refuse is not worth a browser.
    const ready = rules.filter(([, problems]) => !problems.some((problem) => problem.startsWith('[missing]'))).map(([name]) => name);
    for (let index = 0; index < ready.length; index += 24) {
      const { results, types } = await ask('/check', { names: ready.slice(index, index + 24) });
      bad += print(Object.entries(results));
      if (types.length) console.log(`Types:\n    ${types.join('\n    ')}`);
      bad += types.length;
    }
  }
  console.log(bad ? `\n${bad} problems in ${wanted.length} pieces` : `${wanted.length} pieces ${command === 'check' ? 'pass' : 'follow the rules'}`);
  process.exitCode = bad ? 1 : 0;
} else if (command === 'film') {
  for (let index = 0; index < names.length; index += 6) {
    const { file, problems } = await ask('/film', { names: names.slice(index, index + 6), width: Number(option('--width') ?? 320), dir: rest.includes('--rtl') ? 'rtl' : undefined, at: option('--at')?.split(',').map(Number), steps });
    console.log(file);
    for (const [name, logged] of Object.entries(problems)) console.log(`  ${name}: ${logged.join('\n    ')}`);
  }
} else if (command === 'same') {
  const pairs = findAlike(names);
  for (const { a, b, share } of pairs) console.log(`${Math.round(share * 100)}%  ${a}  ${b}`);
  console.log(`${pairs.length} pairs too much alike`);
} else {
  console.log('Use: new, check, film, lint, same or list. See the top of tools/pieces.mjs.');
  process.exitCode = 1;
}
