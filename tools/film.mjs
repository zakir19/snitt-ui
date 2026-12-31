/**
 * Shows how something moves: a strip of exact frames after the last step.
 *
 *   pnpm film toggle-group basic --do click:Month
 *   pnpm film dialog basic --do "click:Edit customer" --width 420 --height 520
 *   pnpm film dialog basic --do "click:Edit customer" --do press:Escape --times 0,40,80,120
 *
 * The steps are the same as for `pnpm shot`, plus down:<name> and up: for holding,
 * and at:300,200 to click a spot on the page, such as outside a menu.
 *
 * Under 600 pixels wide it is a phone with a touch screen, where Enter in a message
 * field starts a new line, for example. Use --width 640 for the desk.
 *
 * --clock also steps timers and frames drawn by script: a chart, a countdown, a stream.
 */
import { parseArgs } from 'node:util';
import { request } from './workbench-client.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    dark: { type: 'boolean' },
    rtl: { type: 'boolean' },
    width: { type: 'string', default: '380' },
    height: { type: 'string', default: '260' },
    times: { type: 'string', default: '0,40,80,120,180,240,340,500' },
    do: { type: 'string', multiple: true },
    block: { type: 'boolean' },
    url: { type: 'string' },
    clock: { type: 'boolean' },
  },
});
const [component, example] = positionals;
if (!component || (!example && !values.block && !values.url) || !values.do?.length) {
  console.error('Usage: pnpm film <component> <example> --do click:Month [--width 380] [--times 0,60,120]');
  process.exit(1);
}
const { file, logged } = await request('/film', {
  component,
  example,
  block: values.block ?? false,
  url: values.url,
  clock: values.clock ?? false,
  theme: values.dark ? 'dark' : 'light',
  dir: values.rtl ? 'rtl' : 'ltr',
  width: Number(values.width),
  height: Number(values.height),
  steps: values.do,
  times: values.times.split(',').map(Number),
});
console.log(file);
for (const message of logged) console.log(`console: ${message}`);
