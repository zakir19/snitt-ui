/**
 * Keeps our own tools from taking over the machine. Browsers and test runs are
 * hungry, and this is somebody's laptop: they may be in a call, or in a game.
 *
 * - Everything runs below normal priority, so what the person does goes first.
 * - One heavy job at a time, also between the two workbenches.
 * - A job only starts when there is room, and browsers close when nobody needs them.
 */
import { spawnSync } from 'node:child_process';
import { connect, createServer } from 'node:net';
import { constants, freemem, setPriority, totalmem } from 'node:os';

const MB = 1024 ** 2;
const GATE = Number(process.env.SNITT_GATE ?? 4899);
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export const freeMegabytes = () => Math.round(freemem() / MB);

/** Child processes, such as the browser, start with the priority of their parent. */
export function stepBack() {
  try {
    setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL);
  } catch {
    // Not allowed everywhere. It is a courtesy, not a need.
  }
}

/** Room that has to stay free for everybody else. */
export const RESERVE = Math.min(900, Math.round((totalmem() / MB) * 0.06));

/**
 * Windows also counts what programs were promised, used or not. When that runs
 * out they crash, however much memory looks free. Elsewhere there is no such limit.
 */
function promisedMegabytes() {
  if (process.platform !== 'win32') return Infinity;
  const { stdout } = spawnSync('powershell', ['-NoProfile', '-Command', '(Get-CimInstance Win32_OperatingSystem).FreeVirtualMemory'], { encoding: 'utf8', windowsHide: true, timeout: 15_000 });
  return Number(stdout) ? Math.round(Number(stdout) / 1024) : Infinity;
}

/**
 * Waits until there is room for `needs` megabytes on top of the reserve. After
 * a while it calls `makeRoom`, so we give back what we hold ourselves first.
 */
export async function waitForRoom(needs, { label = 'A job', makeRoom } = {}) {
  let waited = 0;
  const isTight = () => freeMegabytes() < needs + RESERVE || promisedMegabytes() < needs + RESERVE;
  while (isTight()) {
    if (waited === 0) console.log(`${label} waits for memory: ${freeMegabytes()} MB free, ${needs + RESERVE} wanted`);
    if (waited === 6) await makeRoom?.();
    // Better late than never, but only while the machine itself is not in trouble.
    if (waited >= 120 && freeMegabytes() > needs + RESERVE / 2) return;
    if (waited >= 480) throw new Error(`There is not enough free memory for this (${freeMegabytes()} MB). Try again in a few minutes.`);
    await pause(3000);
    waited += 3;
  }
}

/** How long one process may keep the place while another one stands at the door. */
const TURN = Number(process.env.SNITT_TURN ?? 20_000);

/** Whether somebody else asked for the place since we took it. */
let wanted = false;

/** Takes the one place for heavy work. A port belongs to one process, and is free again when that process dies. */
function takeGate() {
  return new Promise((resolve) => {
    const gate = createServer((visitor) => {
      wanted = true;
      visitor.destroy();
    });
    gate.once('error', () => {
      // Taken. Knock, so whoever is inside knows that we are waiting.
      const knock = connect(GATE, '127.0.0.1', () => knock.destroy());
      knock.on('error', () => undefined);
      resolve(undefined);
    });
    gate.listen(GATE, '127.0.0.1', () => resolve(gate));
  });
}

let held;
let since = 0;
let users = 0;
let empty = Promise.resolve();
let sayEmpty = () => undefined;

/**
 * Runs a job while no other process of ours does heavy work. Jobs of the same
 * process share the place, but not for ever: after a while the others get a turn.
 */
export async function heavy(job) {
  while (held && wanted && performance.now() - since > TURN) await empty;
  users += 1;
  held ??= (async () => {
    // Whoever comes while we wait for the place belongs to this turn.
    wanted = false;
    since = Infinity;
    const before = empty;
    empty = new Promise((resolve) => (sayEmpty = resolve));
    await before;
    for (;;) {
      const gate = await takeGate();
      if (gate) {
        since = performance.now();
        wanted = false;
        return gate;
      }
      await pause(200 + Math.random() * 200);
    }
  })();
  try {
    await held;
    return await job();
  } finally {
    users -= 1;
    if (!users) {
      const gate = await held;
      const leave = sayEmpty;
      held = undefined;
      // Give the other side a chance before we take it again.
      gate.close(() => setTimeout(leave, 500));
    }
  }
}

/**
 * For small tools that open a browser of their own for a few pictures. Drawing WebGL
 * without a graphics card takes every core there is, so they go one after another.
 * The place is free again when the process ends.
 */
export async function oneAtATime(port = 4898) {
  const take = () =>
    new Promise((resolve) => {
      const place = createServer();
      place.once('error', () => resolve(false));
      place.listen(port, '127.0.0.1', () => {
        place.unref();
        resolve(true);
      });
    });
  while (!(await take())) await pause(250 + Math.random() * 250);
}

/**
 * Looks after something expensive, such as a browser: closes it when it was
 * idle for `rest` seconds, and at once when the machine is about to run out.
 */
export function watchOver({ isBusy, close, rest = 45, danger = 450, onDanger }) {
  let idle = 0;
  setInterval(() => {
    const free = freeMegabytes();
    if (free < danger) {
      console.log(`Only ${free} MB free. Closing our browsers.`);
      void (isBusy() ? onDanger?.() : close());
      return;
    }
    idle = isBusy() ? 0 : idle + 3;
    if (idle === rest) void close();
  }, 3000).unref();
}
