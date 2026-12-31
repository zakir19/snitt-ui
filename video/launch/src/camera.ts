import { clamp, ease, mix } from './kit.ts';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Look {
  t: number;
  /** What comes into the middle, in the measure of the thing itself. */
  x: number;
  y: number;
  zoom: number;
  /** Seconds on the way there. */
  way?: number;
  curve?: (share: number) => number;
}

/** Where something is inside a stage that stands still, before the camera moves it. */
export function boxIn(stage: HTMLElement, target: Element | null | undefined): Box {
  if (!target) throw new Error('The camera has nothing to look at');
  const [a, b] = [stage.getBoundingClientRect(), target.getBoundingClientRect()];
  const scale = a.width / stage.offsetWidth;
  return { x: (b.left - a.left + b.width / 2) / scale, y: (b.top - a.top + b.height / 2) / scale, w: b.width / scale, h: b.height / scale };
}

/** Goes from look to look. The zoom changes by the same share at any size, so it never seems to speed up. */
export function camera(t: number, looks: Look[]): Look {
  let now = looks[0]!;
  for (const next of looks.slice(1)) {
    const way = next.way ?? 0.7;
    if (t <= next.t - way) break;
    const s = (next.curve ?? ease.travel)(clamp((t - next.t + way) / way));
    const zoom = Math.exp(mix(Math.log(now.zoom), Math.log(next.zoom), s));
    // The place follows the zoom, so what it goes towards comes closer in a straight line.
    const p = Math.abs(next.zoom - now.zoom) < 0.01 ? s : (1 / zoom - 1 / now.zoom) / (1 / next.zoom - 1 / now.zoom);
    now = { ...next, x: mix(now.x, next.x, p), y: mix(now.y, next.y, p), zoom };
  }
  return now;
}

export const aim = (stage: HTMLElement, { x, y, zoom }: Look, at: [number, number] = [960, 540]): void => {
  stage.style.transform = `translate(${(at[0] - x * zoom).toFixed(3)}px, ${(at[1] - y * zoom).toFixed(3)}px) scale(${zoom.toFixed(5)})`;
};
/** Middle of an element in the picture as it is now, if it is still there. */
export const middle = (element: Element | null | undefined, across = 0.5, down = 0.6): [number, number] | undefined => {
  if (!element?.isConnected) return undefined;
  const box = element.getBoundingClientRect();
  return [box.left + box.width * across, box.top + box.height * down];
};
