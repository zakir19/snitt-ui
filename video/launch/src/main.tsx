import './film.css';
import { chain } from './chain.ts';
import { intro } from './intro.ts';
import { chat } from './chat.tsx';
import { montage } from './montage.ts';
import { moves } from './moves.ts';
import { wall } from './wall.ts';
import { end } from './end.ts';
import { shop } from './shop.tsx';
import { CUES, at, type Scene } from './kit.ts';
import { layer } from './words.ts';

const film = document.querySelector<HTMLElement>('#film')!;
const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
film.append(canvas);
const ctx = canvas.getContext('2d', { alpha: true })!;
void layer;
/** What the hand is drawn on, over everything. */
const upper = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
const top = upper.getContext('2d')!;

const pictures = montage(ctx);
const shopScene = shop(top);
const wallScene = wall(ctx);
const scenes: Scene[] = [chain(ctx), intro(ctx), pictures, moves(top), shopScene, chat(ctx, top, () => shopScene.layers), wallScene, end(ctx)];
film.append(upper);
const LENGTH = Math.max(...scenes.map(({ to }) => to));
const on = new Set<Scene>();

declare global {
  interface Window {
    clock: { now: number; to: (time: number, isLive?: boolean) => Promise<void>; real: { timer: typeof setTimeout; frame: typeof requestAnimationFrame }; holdAnimations: () => void; breathe: () => Promise<void> };
    film: unknown;
  }
}

/** Draws the film as it is at `t` seconds. Time only goes forward, except for a jump to a later scene. */
async function seek(t: number): Promise<void> {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1920, 1080);
  top.setTransform(1, 0, 0, 1, 0, 0);
  top.clearRect(0, 0, 1920, 1080);
  const now = scenes.filter(({ from, to }) => t >= from - 1e-6 && t < to - 1e-6);
  for (const scene of [...on]) {
    if (now.includes(scene)) continue;
    on.delete(scene);
    await scene.show?.(false);
  }
  for (const scene of now) {
    if (on.has(scene)) continue;
    on.add(scene);
    await scene.show?.(true);
  }
  await window.clock.to(t * 1000, now.some(({ live }) => live));
  for (const scene of now) scene.draw(t);
  if (now.some(({ live }) => live)) window.clock.holdAnimations();
}

const ready = (async () => {
  await Promise.all(["760 100px 'Snitt Grotesk'", "520 58px 'Snitt Grotesk'", "400 100px 'Snitt Wide'"].map((face) => document.fonts.load(face)));
  await document.fonts.ready;
  await pictures.ready;
  await wallScene.ready();
})();

window.film = {
  ready,
  length: LENGTH,
  beat: at(1),
  seek,
  cues: CUES,
  /** Where scenes with a memory begin: a jump into one has to start there. */
  liveFrom: (t: number) => scenes.filter(({ from, to, live }) => live && t > from && t < to).map(({ from }) => from),
  blur: (t: number) => Math.max(1, ...scenes.filter(({ from, to }) => t >= from && t < to).map(({ blur }) => blur?.(t) ?? 1)),
};
