'use client';

import { useMemo, useRef, type ComponentProps } from 'react';
import { useFrame, useReducedMotion } from '../kit/live.ts';
import { usePointer } from '../kit/pointer.ts';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-brushed-velvet{position:relative;isolation:isolate;display:grid;place-items:center;width:100%;height:100%;background:var(--sp-tone);color:var(--sp-on-tone);overflow:clip;touch-action:pan-y}
.sp-brushed-velvet canvas{position:absolute;inset:0;z-index:-1}
`;

/** How many short strokes the cloth remembers. Each takes five numbers: from, to and how fresh. */
const KEPT = 36;

/** Segments and seconds of the one stroke the cloth gets before anybody touches it. */
const STEPS = 22;
const GREETING = 1.3;

/** One point of that stroke: a long sweep down to the left, against the nap, so all of it comes up light. */
const greeting = (t: number): [number, number] => [0.86 - 0.72 * t, 0.72 - 0.4 * t + 0.09 * Math.sin(t * Math.PI * 2)];

/** Adds one stroke and forgets the oldest. */
function lay(trail: number[], from: readonly [number, number], to: readonly [number, number]): void {
  trail.splice(0, 5);
  trail.push(from[0], from[1], to[0], to[1], 1);
}

const fragment = `
uniform float trail[180];
uniform vec3 cloth;
uniform float width;
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  // The nap lies down and to the right until a hand says otherwise.
  vec2 lie = normalize(vec2(.8, -.6));
  float ragged = (noise(p * 13.) - .5) * .022;
  float brushed = 0.;
  float standing = noise(p * 17. + 4.);
  for (int i = 0; i < 36; i++) {
    float fresh = trail[i * 5 + 4];
    if (fresh <= 0.) continue;
    vec2 a = vec2(trail[i * 5] * aspect, trail[i * 5 + 1]), b = vec2(trail[i * 5 + 2] * aspect, trail[i * 5 + 3]);
    vec2 ab = b - a, ap = p - a;
    float along = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-6), 0., 1.);
    float near = length(ap - ab * along);
    // Most strokes are nowhere near this pixel: leave before the costly part.
    if (near > width * 1.15 + .03) continue;
    // The edge frays into single tufts that lie the way the stroke went.
    vec2 way = normalize(ab + 1e-5);
    float fray = (noise(vec2(dot(p, way) * 24., dot(p, vec2(-way.y, way.x)) * 150.)) - .5) * .036;
    float d = near + ragged + fray;
    // Tufts stand up one by one, not all at once.
    float w = smoothstep(width * 1.15, width * .4, d) * smoothstep(0., .35, fresh * 1.35 - standing * .35);
    lie = normalize(mix(lie, normalize(ab + 1e-5), w) + 1e-4);
    brushed = max(brushed, w);
  }

  // Soft folds under the cloth, so it is a surface and not a colour.
  // Stretched along a slant, so they hang like drapery.
  vec2 q = turn(-.6) * p * vec2(2.6, .8);
  float bend = noise(q * .9 + vec2(0., time * .04)) * 1.3;
  float fold = noise(q + vec2(bend, 0.));
  float slope = noise(q + vec2(bend + .09, 0.)) - fold;

  vec2 px = uv * resolution / resolution.y * 360.;
  vec2 f = vec2(dot(px, lie), dot(px, vec2(-lie.y, lie.x)));
  float fibre = noise(f * vec2(.11, .75)) - .5 + (noise(f * vec2(.3, 1.6) + 7.) - .5) * .6;
  float toward = dot(lie, normalize(vec2(.55, .83)));
  float light = .74 + slope * 1.8 + (fold - .5) * .25 - toward * .34 + fibre * (.22 + .2 * brushed);
  vec3 c = cloth * light;
  // Velvet catches light at a grazing angle, where the pile leans away.
  c = mix(c, mix(cloth, vec3(1.), .55), clamp(-toward, 0., 1.) * .4 * (.7 + fibre) + pow(clamp(slope * 7., 0., 1.), 2.) * .2);
  c += (hash(floor(px * 1.3)) - .5) * .07;
  c *= 1. - .3 * pow(length(uv - .5) * 1.25, 3.);
  return vec4(c, 1.);
}`;

export interface BrushedVelvetProps extends ComponentProps<'div'> {
  /** The colour of the cloth. Any CSS colour. */
  color?: string;
  /** How wide the hand is, as part of the height. */
  hand?: number;
  /** Seconds until the nap has stood up again. */
  recover?: number;
}

/** Velvet that keeps the way you stroked it. A first stroke shows how. The path reads lighter or darker until the nap stands back up. */
export function BrushedVelvet({ color = 'var(--sp-tone)', hand = 0.085, recover = 7, className, children, ...props }: BrushedVelvetProps) {
  const box = useRef<HTMLDivElement>(null);
  const less = useReducedMotion();
  // The shader reads this array on every frame, so writing to it needs no rendering.
  // With less motion the greeting stroke is simply there.
  const trail = useMemo(() => {
    const data = Array.from({ length: KEPT * 5 }, () => 0);
    if (less) for (let step = 0; step < STEPS; step++) lay(data, greeting(step / STEPS), greeting((step + 1) / STEPS));
    return data;
  }, [less]);
  const hello = useRef({ time: -0.4, laid: 0 });
  const last = useRef<{ u: number; v: number } | null>(null);
  const wake = useFrame(box, ({ delta, still }) => {
    if (still) return;
    const data = trail;
    const show = hello.current;
    show.time += delta;
    const t = Math.min(1, Math.max(0, show.time / GREETING));
    const due = Math.floor(t * t * (3 - 2 * t) * STEPS);
    for (; show.laid < due; show.laid++) lay(data, greeting(show.laid / STEPS), greeting((show.laid + 1) / STEPS));
    let left = show.laid < STEPS;
    for (let at = 4; at < data.length; at += 5) {
      data[at] = Math.max(0, (data[at] ?? 0) - delta / recover);
      left ||= (data[at] ?? 0) > 0;
    }
    return left;
  });

  usePointer(box, ({ u, v, inside }) => {
    if (!inside) {
      last.current = null;
      return;
    }
    const from = last.current;
    const data = trail;
    // A real hand takes over from the greeting.
    hello.current.laid = STEPS;
    if (from) {
      const size = box.current;
      const moved = Math.hypot((u - from.u) * (size?.offsetWidth ?? 1), (v - from.v) * (size?.offsetHeight ?? 1));
      if (moved < 3) return;
      // A short move lengthens the newest stroke, so the cloth remembers a long path.
      const end = data.length - 5;
      const long = Math.hypot((u - (data[end] ?? 0)) * (size?.offsetWidth ?? 1), (1 - v - (data[end + 1] ?? 0)) * (size?.offsetHeight ?? 1));
      if (long < 24 && (data[end + 4] ?? 0) > 0.9) data.splice(end + 2, 3, u, 1 - v, 1);
      else {
        lay(data, [from.u, 1 - from.v], [u, 1 - v]);
      }
      wake();
    }
    last.current = { u, v };
  });

  return (
    <>
      <Style name="brushed-velvet">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-brushed-velvet', className)}>
        <Shader fragment={fragment} uniforms={{ trail, cloth: color, width: hand }} still={1} sharpness={1} />
        {children}
      </div>
    </>
  );
}
