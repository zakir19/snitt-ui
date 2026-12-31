#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { status, upgrade } from './commands.mjs';
import { UserError } from './project.mjs';
import { createRegistry, DEFAULT_REGISTRY } from './registry.mjs';

const HELP = `Keeps the Snitt components you copied up to date.

  npx @snitt-ui/cli status               what is outdated, and what you changed
  npx @snitt-ui/cli upgrade [names…]     bring in updates and keep your changes

  --dry-run          show what would happen, write nothing
  --registry <url>   use another registry
  --cwd <folder>     run somewhere else

To add a component, use the shadcn CLI: npx shadcn@latest add @snitt-ui/button`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    help: { type: 'boolean', short: 'h' },
    'dry-run': { type: 'boolean' },
    registry: { type: 'string', default: process.env.SNITT_REGISTRY ?? DEFAULT_REGISTRY },
    cwd: { type: 'string', default: process.cwd() },
  },
});

const [command, ...names] = positionals;
const context = {
  cwd: values.cwd,
  names,
  dryRun: values['dry-run'] ?? false,
  registry: createRegistry(values.registry),
  print: (line) => console.log(line),
};

try {
  if (values.help || !command) console.log(HELP);
  else if (command === 'status') process.exitCode = await status(context);
  else if (command === 'upgrade') process.exitCode = await upgrade(context);
  else throw new UserError(`There is no command "${command}".\n\n${HELP}`);
} catch (error) {
  if (!(error instanceof UserError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
