'use client';

import { useMemo, useRef, useState, type ComponentProps } from 'react';
import { useHold } from '../kit/hold.ts';
import { useFrame } from '../kit/live.ts';
import { Shader } from '../kit/shader.tsx';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-blind-deboss{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#efebe2,#4c4942);overflow:clip}
.sp-blind-deboss canvas{position:absolute;inset:0;z-index:-1}
.sp-blind-deboss-press{position:absolute;inset:0;width:100%;touch-action:pan-y;-webkit-user-select:none;user-select:none}
.sp-blind-deboss-press:focus-visible{outline-offset:-4px}
`;

/** Impressions the sheet keeps. The oldest goes when a new one needs its place. */
const KEPT = 4;

const fragment = `
uniform float dies[${KEPT * 4}];
uniform float radius;
uniform vec3 stock;
float peak(vec2 p, vec2 top, float half_, float base) {
  vec2 q = vec2(abs(p.x - top.x), p.y - top.y);
  float tall = top.y - base;
  return max(dot(q, normalize(vec2(tall, half_))), base - p.y);
}
// The die: a ring, a ring of pearls, two peaks with snow, a low sun and water.
float die(vec2 p) {
  float l = length(p);
  float d = abs(l - .93) - .045;
  float slice = TAU / 36.;
  float a = (floor(atan(p.y, p.x) / slice) + .5) * slice;
  d = min(d, length(p - .78 * vec2(cos(a), sin(a))) - .028);
  float hills = min(peak(p, vec2(-.17, .4), .46, -.17), peak(p, vec2(.22, .22), .38, -.17));
  float snow = abs(p.y - (.19 + .05 * abs(fract(p.x * 7.) - .5) * 2.)) - .022;
  d = min(d, max(hills, -snow));
  d = min(d, length(p - vec2(.34, .42)) - .1);
  for (int i = 0; i < 3; i++) {
    float y = -.29 - float(i) * .13;
    float wave = abs(p.y - y - .022 * sin(p.x * 17. + float(i) * 2.)) - .027;
    d = min(d, max(wave, abs(p.x) - .5 + float(i) * .09));
  }
  return d;
}
// Height of the paper in die radii. Negative is pressed in.
float surface(vec2 p, out float inside) {
  float h = 0.;
  inside = 0.;
  for (int i = 0; i < ${KEPT}; i++) {
    float deep = dies[i * 4 + 2], sag = dies[i * 4 + 3];
    if (deep <= 0.) continue;
    vec2 q = (p - vec2(dies[i * 4] * aspect, dies[i * 4 + 1])) / radius;
    float far = dot(q, q);
    h -= sag * .09 * exp(-far * .8);
    if (far > 1.7) continue;
    // A soft shoulder while the die is light, a crisp one when it is home.
    float bevel = mix(.075, .022, min(deep, 1.));
    float cut = smoothstep(bevel, -bevel, die(q));
    float plate = smoothstep(.04, -.02, length(q) - 1.14);
    h -= (cut * .07 + plate * .016) * deep;
    inside = max(inside, cut * min(deep, 1.));
  }
  return h;
}
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 px = uv * resolution / resolution.y * 360.;
  float inside, other;
  float e = 1. / resolution.y * 1.2;
  float h = surface(p, inside);
  float hx = surface(p + vec2(e, 0.), other), hy = surface(p + vec2(0., e), other);
  // Cotton: short fibres lying every way, over a lumpy sheet.
  vec2 warp = px + vec2(noise(px * .09), noise(px * .09 + 9.)) * 9.;
  float fibre = noise(turn(.5) * warp * vec2(.09, .55)) + noise(turn(-.9) * warp * vec2(.1, .6) + 3.) + noise(turn(1.9) * warp * vec2(.08, .5) + 8.) - 1.5;
  float tooth = noise(px * .42) - .5 + (noise(px * .11) - .5) * .8;
  float loft = 1. - inside * .86;
  vec2 rough = vec2(
    noise((px + vec2(1.4, 0.)) * .42) - noise((px - vec2(1.4, 0.)) * .42),
    noise((px + vec2(0., 1.4)) * .42) - noise((px - vec2(0., 1.4)) * .42));
  vec3 n = normalize(vec3(-(hx - h) * radius / e - rough.x * .38 * loft, -(hy - h) * radius / e - rough.y * .38 * loft, 1.));
  vec3 sun = normalize(vec3(-.62, .68, .5));
  float light = dot(n, sun) - sun.z;
  // The far wall of a hollow faces away and shades the floor beside it.
  float shade = 0.;
  if (inside > 0.) {
    float high;
    float up = surface(p + sun.xy * radius * .055, high);
    shade = clamp((up - h) * 17., 0., 1.);
  }
  vec3 c = stock * (1. + light * .42);
  c *= 1. - shade * .17 - inside * .035;
  // Dark paper has little to shade with, so its lit edges have to carry the shape.
  float dim = 1. - dot(stock, vec3(.333));
  c += light * (.04 + dim * .11) + max(light, 0.) * (.06 + dim * .08);
  c += (fibre * .032 + tooth * .032) * loft;
  c += (hash(floor(px)) - .5) * .025;
  c *= 1. + .045 * (uv.y - uv.x * .6) - .12 * pow(length(uv - .5), 3.);
  return vec4(c, 1.);
}`;

export interface BlindDebossProps extends ComponentProps<'div'> {
  /** Size of the die, as part of the height. */
  size?: number;
  /** Colour of the paper. Any CSS colour. */
  color?: string;
  /** Read out for the surface you press. */
  label?: string;
}

/** Thick cotton paper that takes a die without ink. Press and hold, and the shape sinks in and stays. */
export function BlindDeboss({ size = 0.31, color = 'light-dark(#eeeae0,#57534b)', label = 'Press the die into the paper', className, children, ...props }: BlindDebossProps) {
  const box = useRef<HTMLDivElement>(null);
  const [, setMoved] = useState(0);
  // The first one is a kiss: the die has only just touched the sheet.
  const sheet = useMemo(() => {
    const dies = Array.from({ length: KEPT * 4 }, () => 0);
    dies.splice(0, 4, 0.5, 0.5, 0.24, 0);
    return { dies, depth: Array.from({ length: KEPT }, () => 0.24), sag: createSpring(0, { bounce: 0.45, duration: 420 }) };
  }, []);
  const press = useRef({ at: 0, down: false, used: 1 });

  const wake = useFrame(box, ({ delta, still }) => {
    const { at, down } = press.current;
    const slot = at * 4;
    const home = sheet.depth[at] ?? 0;
    // Down fast and then ever slower. Let go, and the fibres give a little back.
    const aim = down ? 1.12 : home;
    const now = sheet.dies[slot + 2] ?? 0;
    sheet.dies[slot + 2] = still ? aim : now + (aim - now) * Math.min(1, delta * (down ? 4.5 : 16));
    sheet.sag.target = down ? 1 : 0;
    sheet.dies[slot + 3] = sheet.sag.step({ delta, still });
    return down || !sheet.sag.resting || Math.abs(aim - now) > 0.002;
  });

  const hold = useHold({
    onStart: ({ x, y }) => {
      const element = box.current;
      if (!element) return;
      const u = x / element.offsetWidth;
      const v = 1 - y / element.offsetHeight;
      const reach = size * element.offsetHeight * 0.75;
      let at = 0;
      while (at < press.current.used && Math.hypot((u - (sheet.dies[at * 4] ?? 0)) * element.offsetWidth, (v - (sheet.dies[at * 4 + 1] ?? 0)) * element.offsetHeight) > reach) at++;
      if (at === press.current.used) {
        at %= KEPT;
        press.current.used = Math.min(KEPT, press.current.used + 1);
        sheet.dies.splice(at * 4, 4, u, v, 0.05, 0);
        sheet.depth[at] = 0;
      }
      press.current.at = at;
      press.current.down = true;
      wake();
      setMoved((count) => count + 1);
    },
    onEnd: () => {
      const { at } = press.current;
      press.current.down = false;
      sheet.depth[at] = Math.max(0.5, (sheet.dies[at * 4 + 2] ?? 0) * 0.86);
      wake();
    },
  });

  return (
    <>
      <Style name="blind-deboss">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-blind-deboss', className)}>
        <Shader fragment={fragment} uniforms={{ dies: sheet.dies, radius: size, stock: color }} still={1} />
        <button type="button" className="sp-blind-deboss-press" aria-label={label} {...hold} />
        {children}
      </div>
    </>
  );
}
