'use client';

import { useMemo, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { usePointer } from '../kit/pointer.ts';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-kelvin-wake{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#8fb6c6,#10303f);overflow:clip;touch-action:pan-y}
.sp-kelvin-wake canvas{position:absolute;inset:0;z-index:-1}
`;

/** Points of the course the water remembers, and how far apart they lie. */
const KEPT = 32;
const APART = 17;

const fragment = `
uniform float path[${KEPT * 2}];
uniform float boat[8];
uniform vec3 water, glint, foam, hull;
uniform float crest;
// Device pixels in one CSS pixel.
float dots;
vec2 P(int i) { return vec2(path[i * 2], path[i * 2 + 1]); }
// The pattern a boat leaves in deep water: crosswise waves and feathered ones, inside 19.5 degrees each side.
float wake(float x, float y) {
  if (x < 4.) return 0.;
  float r = y / x, c = min(r, .3534), k = TAU / crest;
  float root = sqrt(max(0., 1. - 8. * c * c));
  float u = 2. * c / (1. + root), v = (1. + root) / (4. * max(c, .02));
  float yy = c * x;
  float across = cos(k * sqrt(1. + u * u) * (x - yy * u) + PI * .25);
  float phase = k * sqrt(1. + v * v) * (x - yy * v);
  float feather = cos(phase - PI * .25);
  // Crests closer than a few pixels would only hatch the water, above all in a tight turn.
  float fine = smoothstep(2.6, 1.3, v) * smoothstep(1., .55, fwidth(phase) * dots);
  float far = pow(crest / (x + 12.), .33);
  float rim = 1. + 1.1 * exp(-pow((r - .32) * 22., 2.));
  float inside = smoothstep(.43, .34, r);
  return (across * .5 + feather * fine * .85 * rim) * far * inside * smoothstep(4., 30., x);
}
vec4 paint(vec2 uv) {
  vec2 size = vec2(boat[0], boat[1]), head = vec2(boat[2], boat[3]);
  vec2 p = uv * size;
  float near = 1e5;
  for (int i = 0; i < ${KEPT - 1}; i++) {
    vec2 a = P(i), ab = P(i + 1) - a;
    float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-3), i == 0 ? -40. : 0., i == ${KEPT - 2} ? 3. : 1.);
    near = min(near, length(p - a - ab * t));
  }
  // How far behind the boat, blended where the course bends so that nothing tears.
  float along = 0., total = 0., gone = 0.;
  for (int i = 0; i < ${KEPT - 1}; i++) {
    vec2 a = P(i), ab = P(i + 1) - a;
    float len = length(ab);
    float t = clamp(dot(p - a, ab) / max(len * len, 1e-3), i == 0 ? -40. : 0., i == ${KEPT - 2} ? 3. : 1.);
    float w = exp(-(length(p - a - ab * t) - near) / 7.);
    along += w * (gone + t * len);
    total += w;
    gone += len;
  }
  along /= total;
  float power = boat[6], lead = boat[7];
  float x = along + lead;
  dots = resolution.y / size.y;
  // Where two stretches of the course lie equally near, the distance behind the boat races, and
  // the crests would pile up into a bundle of hair lines. The water stays calm there.
  float strong = power * exp(-x / (size.x * 1.7)) * smoothstep(2.6, 1.5, fwidth(x) * dots);
  float high = wake(x, near);
  float h = high * strong;
  // Still water is never quite still.
  float ripple = (noise(p * vec2(.014, .03) + vec2(time * .16, 0.)) + noise(p * .045 - time * .11) * .45 - .72) * .24;
  // The slope of the waves, from how they change along and across the course. Taken from the
  // picture itself it would step in blocks of four pixels on the finest crests.
  vec2 change = vec2(wake(x + .6, near) - high, wake(x, near + .6) - high) / .6 * strong;
  vec2 slope = vec2(dot(change, vec2(dFdx(x), dFdx(near))), dot(change, vec2(dFdy(x), dFdy(near))));
  slope = (slope + vec2(dFdx(ripple), dFdy(ripple))) * dots * crest * .2;
  h += ripple;
  float lit = dot(slope, vec2(-.55, .83));
  vec3 c = mix(water * .9, water * 1.08, smoothstep(0., 1., uv.y + .15 * noise(p * .006)));
  c = mix(c, water * .52, clamp(-lit * .85 - h * .12, 0., .75));
  c = mix(c, glint, clamp(lit * .9 + h * .18, 0., .9));
  // White water: on the steepest crests, and churned up in a lane behind the stern.
  float grain = noise(p * .32 + vec2(time * 2., 0.));
  c = mix(c, foam, smoothstep(.5, 1.05, h + grain * .25) * .75);
  float back = along - 14.;
  float lane = exp(-pow(near / (3.5 + max(back, 0.) * .035), 2.)) * exp(-max(back, 0.) / 150.) * smoothstep(-2., 8., back);
  c = mix(c, foam, smoothstep(.25, .7, lane * (.55 + grain)) * power);

  // The boat, pointed at the bow and square at the stern.
  vec2 dir = vec2(boat[4], boat[5]);
  vec2 q = vec2(dot(p - head, dir), dot(p - head, vec2(-dir.y, dir.x)));
  float wide = 8.5 * sqrt(clamp(1. - pow(max(q.x + 3., 0.) / 21., 2.), 0., 1.));
  float body = max(max(abs(q.y) - wide, -15. - q.x), q.x - 18.);
  vec2 s = q + vec2(dot(vec2(-4., 5.), dir), dot(vec2(-4., 5.), vec2(-dir.y, dir.x))) * -1.;
  float wideS = 8.5 * sqrt(clamp(1. - pow(max(s.x + 3., 0.) / 21., 2.), 0., 1.));
  c *= 1. - .28 * smoothstep(3., -3., max(max(abs(s.y) - wideS, -15. - s.x), s.x - 18.));
  float aa = 1. / dots;
  c = mix(c, foam, smoothstep(aa, -aa, body - 1.8));
  c = mix(c, hull, smoothstep(aa, -aa, body));
  c = mix(c, foam, smoothstep(aa, -aa, body + 3.2));
  c = mix(c, hull * .8, smoothstep(aa, -aa, max(abs(q.x + 2.) - 2.2, abs(q.y) - wide + 2.4)));
  c = mix(c, vec3(.13, .15, .17), smoothstep(aa, -aa, length(q - vec2(-7., 0.)) - 3.));
  return vec4(c, 1.);
}`;

export interface KelvinWakeProps extends ComponentProps<'div'> {
  /** Distance from one crest to the next, in pixels. Faster boats make longer waves. */
  wavelength?: number;
  /** Top speed of the boat, in pixels a second. */
  speed?: number;
  /** Paint of the boat. Any CSS colour. */
  color?: string;
}

/** A small boat that follows the pointer over still water and drags its V of feathered waves along. */
export function KelvinWake({ wavelength = 42, speed = 150, color = '#d9482b', className, children, ...props }: KelvinWakeProps) {
  const box = useRef<HTMLDivElement>(null);
  const [, setReady] = useState(false);
  const data = useMemo(() => ({ path: Array.from({ length: KEPT * 2 }, () => 0), boat: [1, 1, 0, 0, 1, 0, 0, 0] }), []);
  const sea = useRef({ width: 0, height: 0, x: 0, y: 0, angle: 0, pace: 0, coast: 0, round: 0, idle: 9 });
  const pointer = usePointer(box, () => wake());

  const sail = (delta: number): void => {
    const now = sea.current;
    const { width, height, path, boat } = { ...now, ...data };
    const hand = pointer.current;
    now.idle = hand?.inside ? 0 : now.idle + delta;
    // Nobody at the helm: a long lazy round of the water.
    if (now.idle > 2.5) now.round += (delta * speed * 0.42) / (width * 0.3 + height * 0.2);
    const aimX = hand?.inside ? hand.x : width * (0.5 + 0.3 * Math.cos(now.round));
    const aimY = hand?.inside ? height - hand.y : height * (0.52 + 0.24 * Math.sin(now.round));
    const far = Math.hypot(aimX - now.x, aimY - now.y);
    const want = far < 10 ? 0 : Math.min(speed, far * 2.4);
    now.pace += (want - now.pace) * Math.min(1, delta * (want > now.pace ? 2.4 : 5));
    if (far > 10) {
      const off = Math.atan2(aimY - now.y, aimX - now.x) - now.angle;
      const turn = 2.6 + 160 / (now.pace + 30);
      now.angle += Math.max(-turn * delta, Math.min(turn * delta, Math.atan2(Math.sin(off), Math.cos(off))));
    }
    now.x += Math.cos(now.angle) * now.pace * delta;
    now.y += Math.sin(now.angle) * now.pace * delta;
    path[0] = now.x;
    path[1] = now.y;
    if (Math.hypot(now.x - (path[2] ?? 0), now.y - (path[3] ?? 0)) > APART) {
      path.pop();
      path.pop();
      path.unshift(now.x, now.y);
    }
    const [, , , , , , power = 0, lead = 0] = boat;
    const moving = now.pace > 22;
    if (moving) now.coast = now.pace;
    else now.coast *= Math.exp(-delta / 2);
    boat[6] = moving ? power + (Math.min(1, now.pace / 90) - power) * Math.min(1, delta * 3) : power * Math.exp(-delta / 2.8);
    // Stopped, the waves keep going and leave the boat behind.
    boat[7] = moving ? lead * Math.exp(-delta * 4) : lead + now.coast * 0.8 * delta;
    boat.splice(0, 6, width, height, now.x, now.y, Math.cos(now.angle), Math.sin(now.angle));
  };

  const wake = useFrame(box, ({ delta, still }) => {
    const element = box.current;
    if (!element?.offsetWidth) return;
    const now = sea.current;
    if (now.width !== element.offsetWidth || now.height !== element.offsetHeight) {
      const fresh = !now.width;
      now.width = element.offsetWidth;
      now.height = element.offsetHeight;
      // The boat has already been under way when you first see it.
      Object.assign(now, { x: -40, y: now.height * 0.2, angle: 0.35, pace: speed * 0.6, round: 4.4 });
      data.path.forEach((_, index) => (data.path[index] = index % 2 ? now.y - Math.floor(index / 2) * 6 : now.x - Math.floor(index / 2) * APART));
      for (let step = 0; step < 200; step++) sail(1 / 60);
      if (fresh) setReady(true);
    }
    if (!still) sail(delta);
  });

  return (
    <>
      <Style name="kelvin-wake">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-kelvin-wake', className)}>
        <Shader
          fragment={fragment}
          uniforms={{ ...data, crest: wavelength, hull: color, water: 'light-dark(#7fabbd,#123849)', glint: 'light-dark(#e4f1f4,#6fa3b4)', foam: 'light-dark(#fdfefc,#d3e7ea)' }}
          still={3}
          sharpness={1.5}
        />
        {children}
      </div>
    </>
  );
}
