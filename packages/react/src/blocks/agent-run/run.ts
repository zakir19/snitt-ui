/**
 * The run in this block is a script. Swap it for your agent's events: the screen
 * only needs to know which step is at work, what it has printed and what it is
 * waiting for.
 */
import type { DiffDecision } from '@snitt-ui/react/diff-view';
import type { PlanStep } from '@snitt-ui/react/plan';
import type { ToolPart } from '@snitt-ui/react/tool-call';

/** How often the run moves on, in milliseconds. */
export const TICK = 50;
/** Ticks spent writing the change before it can be reviewed. */
const WRITE = 24;
/** Ticks between the last decision and the next step, to see the lines settle. */
const BEAT = 16;
/** Ticks between two lines of output. */
const LINE = 7;

export const STEPS = ['read', 'test', 'edit', 'verify', 'publish'] as const;
export const DONE = STEPS.length;

export const before = `export const SHIPPING_FEE = 49;
export const FREE_FROM = 500;

/** Countries we send to with PostNord. */
export const COUNTRIES = ['SE', 'NO', 'DK', 'FI'];

export function canShipTo(country: string) {
  return COUNTRIES.includes(country);
}

export function shippingFor(order: Order) {
  if (order.total >= FREE_FROM) {
    return 0;
  }
  return SHIPPING_FEE;
}
`;

export const after = before
  .replace('FREE_FROM = 500', 'FREE_FROM = 600')
  .replace('if (order.total >= FREE_FROM)', 'if (order.customer.isMember || order.total >= FREE_FROM)');

export interface Run {
  stage: number;
  /** Ticks into the step at work. */
  tick: number;
  /** Ticks of work in all, which is what costs. */
  spent: number;
  stopped: boolean;
  decisions: Readonly<Record<string, DiffDecision>>;
  published: boolean | null;
}

export const fresh: Run = { stage: 0, tick: 0, spent: 0, stopped: false, decisions: {}, published: null };

/** The change has two parts, `h1` the limit and `h2` the rule for members. */
export function review(run: Run): 'open' | 'all' | 'none' | 'part' {
  const taken = [run.decisions.h1, run.decisions.h2];
  if (taken.some((decision) => !decision)) return 'open';
  const accepted = taken.filter((decision) => decision === 'accepted').length;
  return accepted === 2 ? 'all' : accepted === 0 ? 'none' : 'part';
}

export const isWritten = (run: Run): boolean => run.stage > 2 || (run.stage === 2 && run.tick >= WRITE);

export function isWaiting(run: Run): 'review' | 'approval' | null {
  if (run.stage === 2 && run.tick >= WRITE && review(run) === 'open') return 'review';
  if (run.stage === 4 && run.published === null) return 'approval';
  return null;
}

export const isWorking = (run: Run): boolean => !run.stopped && run.stage < DONE && !isWaiting(run);

const baseline = [
  '\u001b[32m✓\u001b[0m charges 49 kr under the limit',
  '\u001b[32m✓\u001b[0m ships free from the limit',
  '\u001b[32m✓\u001b[0m only ships to the Nordic countries',
  '\u001b[32m✓\u001b[0m rounds to whole kronor',
  '',
  '\u001b[1mTests\u001b[0m  4 passed',
];

function verifyLines(run: Run): string[] {
  const member = run.decisions.h2 === 'accepted';
  const limit = run.decisions.h1 === 'accepted';
  return [
    '\u001b[32m✓\u001b[0m charges 49 kr under the limit',
    limit
      ? '\u001b[32m✓\u001b[0m ships free from 600 kr'
      : '\u001b[31m✗\u001b[0m ships free from 600 kr: got free shipping at 500 kr',
    member ? '\u001b[32m✓\u001b[0m ships free for members' : '\u001b[31m✗\u001b[0m ships free for members: got 49 kr, expected 0',
    '\u001b[32m✓\u001b[0m only ships to the Nordic countries',
    '\u001b[32m✓\u001b[0m rounds to whole kronor',
    '',
    member && limit ? '\u001b[1mTests\u001b[0m  5 passed' : '\u001b[1mTests\u001b[0m  \u001b[31m1 failed\u001b[0m, 4 passed',
  ];
}

/** What a test command has printed so far. */
export function output(run: Run, step: 1 | 3): { text: string; running: boolean; exitCode?: number } {
  const lines = step === 1 ? baseline : verifyLines(run);
  const shown = run.stage > step ? lines.length : Math.floor(run.tick / LINE);
  const running = shown < lines.length;
  const failed = step === 3 && review(run) !== 'all';
  return {
    text: lines.slice(0, shown).join('\n'),
    running: running && !run.stopped,
    exitCode: running ? (run.stopped ? 130 : undefined) : failed ? 1 : 0,
  };
}

const call = (name: string, title: string, about: string, done: boolean, duration: number): ToolPart => ({
  type: `tool-${name}`,
  toolCallId: name + about,
  title,
  input: { file: about },
  ...(done ? { state: 'output-available', duration } : { state: 'input-available' }),
});

export function reads(run: Run): ToolPart[] {
  const tick = run.stage > 0 ? Infinity : run.tick;
  const first = call('read', 'Read file', 'src/shipping.ts', tick >= 20, 140);
  return tick < 20 ? [first] : [first, call('search', 'Search the code', 'FREE_FROM', tick >= 46, 380)];
}

export function publishing(run: Run): ToolPart[] {
  return [call('publish', 'Publish to the shop', 'src/shipping.ts', run.stage > 4 || run.tick >= 34, 1700)];
}

const lengths = [52, baseline.length * LINE + 12, WRITE + BEAT, 7 * LINE + 12, 40];

/** One tick further. */
export function advance(run: Run): Run {
  if (!isWorking(run)) return run;
  const next = { ...run, tick: run.tick + 1, spent: run.spent + 1 };
  if (next.tick < lengths[run.stage]!) return next;
  const taken = review(next);
  const stage =
    run.stage === 2 && taken === 'none' ? DONE : run.stage === 3 && taken !== 'all' ? DONE : run.stage + 1;
  return { ...next, stage, tick: 0 };
}

export function outcome(run: Run): 'published' | 'held' | 'failed' | 'unchanged' {
  const taken = review(run);
  if (taken === 'none') return 'unchanged';
  if (taken === 'part') return 'failed';
  return run.published ? 'published' : 'held';
}

export function plan(run: Run, started: boolean): PlanStep[] {
  const titles = ['Read the shipping rules', 'Run the tests', 'Change the rules', 'Run the tests again', 'Publish to the shop'];
  const end = started && run.stage === DONE ? outcome(run) : undefined;
  const waiting = isWaiting(run);
  return titles.map((title, index) => {
    const step: PlanStep = { id: STEPS[index]!, title, status: 'pending' };
    if (!started) return step;
    if (index < run.stage) step.status = 'done';
    if (index === run.stage) {
      step.status = run.stopped ? 'pending' : 'running';
      if (run.stopped) step.description = 'Stopped here';
      else if (waiting) step.description = waiting === 'review' ? 'Waiting for your review' : 'Waiting for your approval';
    }
    if (end === 'unchanged' && index > 2) step.status = 'skipped';
    if (end === 'failed' && index === 3) step.status = 'failed';
    if (end === 'failed' && index === 4) step.status = 'skipped';
    if (end === 'held' && index === 4) step.status = 'skipped';
    return step;
  });
}

/** What the model has read and written, and what that has cost. */
export function usage(run: Run, started: boolean) {
  // In steps while it works, so the figures roll now and then instead of all the time.
  const spent = !started ? 0 : isWorking(run) ? run.spent - (run.spent % 16) : run.spent;
  const parts = [
    { label: 'Instructions', tokens: started ? 6_200 : 0 },
    { label: 'Files', tokens: Math.min(spent, 60) * 210 },
    { label: 'Command output', tokens: Math.max(0, spent - 52) * 64 },
    { label: 'Messages', tokens: spent * 45 },
  ];
  const used = parts.reduce((sum, part) => sum + part.tokens, 0);
  return { parts, used, cost: Math.round(used * 0.0072) / 100, seconds: Math.round((spent * TICK) / 1000) };
}
