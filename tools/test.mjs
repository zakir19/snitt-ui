/**
 * Runs tests through the workbench, without lint or types.
 *
 *   pnpm test:some hooks
 *   pnpm test:some button dialog
 */
import { request } from './workbench-client.mjs';

const { tests, problems } = await request('/test', { components: process.argv.slice(2) });
const broken = tests.filter((test) => test.state === 'failed');
for (const { name, errors } of broken) console.log(`FAIL ${name}\n${errors.join('\n').split('\n').slice(0, 25).join('\n')}\n`);
for (const problem of problems) console.log(problem);
console.log(`${tests.length - broken.length} passed, ${broken.length} failed`);
process.exitCode = broken.length || problems.length ? 1 : 0;
