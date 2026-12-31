import { clamp, cue, ease, mix, share, spring, SPRING } from './kit.ts';

/** A thick paper hand. The tip of its finger is at 0, 0. */
const HAND = new Path2D('M30,62 L30,10.5 a8.6,8.6 0 0 1 17.2,0 L47.2,44 a7.8,7.8 0 0 1 15.6,1 L62.8,49 a7.6,7.6 0 0 1 15.2,1 L78,55 a7,7 0 0 1 14,1 L92,82 C92,101 84,107 81,119 L41,119 C35,105 22,93 11.5,77 C6,68 16,59.5 23.5,66.5 L30,73 Z');
const LINES = new Path2D('M47.4,70 L47.4,90 M62.6,71 L62.6,91 M77.8,73 L77.8,90');

function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, press: number, lean: number, size = 1.18): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((-17 + lean) * Math.PI) / 180);
  const s = size * (1 - press * 0.1);
  ctx.scale(s, s);
  ctx.translate(-38.6, -3);
  const deep = Math.round(mix(17, 7, press) * 2);
  ctx.lineJoin = 'round';
  // The side: the shape again and again, a little further back each time.
  for (let index = deep; index >= 0; index -= 1) {
    ctx.save();
    ctx.translate(-index * 0.36, index * 0.44);
    ctx.fillStyle = '#1d58d8';
    ctx.strokeStyle = '#0c0f18';
    ctx.lineWidth = 5.2;
    if (index === deep || index === 0) ctx.stroke(HAND);
    else {
      ctx.strokeStyle = '#1d58d8';
      ctx.lineWidth = 5.2;
      ctx.stroke(HAND);
    }
    ctx.fill(HAND);
    ctx.restore();
  }
  ctx.strokeStyle = '#0c0f18';
  ctx.lineWidth = 5.2;
  ctx.stroke(HAND);
  ctx.fillStyle = '#fff';
  ctx.fill(HAND);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke(LINES);
  ctx.restore();
}

export interface Stop {
  /** When the finger comes down. */
  t: number;
  /** Where, in pixels of the picture. Asked for every drawn picture, so it stays on what moves. */
  spot: () => [number, number] | undefined;
  /** Seconds on the way there. */
  way?: number;
  /** False when it only goes there. */
  press?: boolean;
  /** What happens when it lets go. */
  act?: () => void;
  gain?: number;
}

/** A hand with a way to go: from stop to stop, in slight curves, pressing on the beat. */
export function hand(stops: Stop[], from: [number, number], to: [number, number], leaves: number): (ctx: CanvasRenderingContext2D, t: number) => void {
  const done = new Set<Stop>();
  stops.forEach(({ t, press = true, gain = 0 }) => {
    if (!press) return;
    cue(t, 'click', { gain });
    cue(t + 0.09, 'release', { gain: gain - 5 });
  });
  /** What it pressed may be gone by now, such as a row that was packed. Then the hand is where it was. */
  const known = new Map<Stop, [number, number]>();
  const spotOf = (stop: Stop): [number, number] | undefined => {
    const spot = stop.spot() ?? known.get(stop);
    if (spot) known.set(stop, spot);
    return spot;
  };
  const before = (index: number): [number, number] => (index > 0 ? spotOf(stops[index - 1]!) : undefined) ?? from;
  let last: [number, number] | undefined;
  let lastT = 0;
  let lean = 0;
  return (ctx, t) => {
    for (const stop of stops) {
      if (stop.act && !done.has(stop) && t >= stop.t + 0.05) {
        done.add(stop);
        stop.act();
      }
    }
    let index = stops.findIndex((stop) => t < stop.t);
    let place: [number, number];
    if (index === -1) index = stops.length;
    const stop = stops[index];
    const a = before(index);
    const b = stop ? (spotOf(stop) ?? a) : to;
    const way = stop ? (stop.way ?? 0.45) : 0.5;
    const start = stop ? stop.t - way - 0.03 : leaves;
    const s = share(t, start, way, stop ? ease.swing : ease.in);
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const bend = Math.min(70, far * 0.14) * Math.sin(s * Math.PI);
    place = [mix(a[0], b[0], s) + bend * 0.5, mix(a[1], b[1], s) - bend];
    let press = 0;
    for (const { t: at, press: isPress = true } of stops) {
      if (!isPress) continue;
      press = Math.max(press, clamp((t - at + 0.07) / 0.07) * (t < at + 0.05 ? 1 : 1 - spring(t - at - 0.05, SPRING.pop)));
    }
    // It leans into the way it goes.
    if (last && t > lastT) lean += (clamp(((place[0] - last[0]) / (t - lastT)) * 0.012, -15, 15) - lean) * clamp((t - lastT) * 14);
    last = place;
    lastT = t;
    if (t < (stops[0]?.t ?? 0) - 1.2 || t > leaves + 0.6) return;
    drawHand(ctx, place[0], place[1], clamp(press), lean);
  };
}
