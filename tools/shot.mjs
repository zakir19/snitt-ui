/**
 * Takes a picture of a component's examples, light and dark side by side.
 *
 *   pnpm shot button
 *   pnpm shot dropdown-menu basic --do "click:Order actions" --do press:ArrowDown
 *   pnpm shot table --mobile --rtl --density compact
 *   pnpm shot button --light        one mode, larger
 *   pnpm shot button --forced       Windows contrast themes
 *   pnpm shot --block sign-in --width 1280 --height 900
 *   pnpm shot home --url http://localhost:4880/ --width 1440 --full
 *
 * Steps for --do: click:, rightclick:, hover:, focus: (a control or text
 * by name), down:, up:, move:x,y (while it is down), css:<selector>, drag:x1,y1,x2,y2, dragover:<selector>,
 * drop:<selector>, press:<Key>, type:<text>, wait:<ms>
 */
import { parseArgs } from 'node:util';
import { request } from './workbench-client.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    light: { type: 'boolean' },
    dark: { type: 'boolean' },
    rtl: { type: 'boolean' },
    mobile: { type: 'boolean' },
    forced: { type: 'boolean' },
    density: { type: 'string' },
    width: { type: 'string' },
    height: { type: 'string' },
    do: { type: 'string', multiple: true },
    block: { type: 'boolean' },
    url: { type: 'string' },
    full: { type: 'boolean' },
  },
});
const [component, example] = positionals;
if (!component) {
  console.error('Usage: pnpm shot <component> [example] [--light|--dark] [--mobile] [--rtl] [--do "click:Open"]');
  process.exit(1);
}

const oneMode = values.light || values.forced ? ['light'] : values.dark ? ['dark'] : undefined;
const { file, logged } = await request('/shot', {
  component,
  example,
  block: values.block ?? false,
  url: values.url,
  // A block is a whole screen, so show all of it unless something was opened.
  full: values.full ?? (values.block && !values.do?.length),
  themes: oneMode ?? ['light', 'dark'],
  dir: values.rtl ? 'rtl' : 'ltr',
  density: values.density,
  width: Number(values.width ?? (values.mobile ? 375 : values.block || values.url ? 1280 : 760)),
  height: Number(values.height ?? (values.mobile ? 680 : values.block || values.url ? 860 : 600)),
  forced: values.forced ?? false,
  steps: values.do ?? [],
});
console.log(file);
for (const message of logged) console.log(`console: ${message}`);
