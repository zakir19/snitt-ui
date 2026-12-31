'use client';

import { useMemo, useRef, type ComponentProps } from 'react';
import { useHold } from '../kit/hold.ts';
import { useFrame } from '../kit/live.ts';
import { usePointer } from '../kit/pointer.ts';
import { Shader } from '../kit/shader.tsx';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-stress-fringes{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#eceef0,#101216);overflow:clip}
.sp-stress-fringes canvas{position:absolute;inset:0;z-index:-1}
.sp-stress-fringes-press{position:absolute;inset:0;width:100%;touch-action:pan-y;-webkit-user-select:none;user-select:none}
.sp-stress-fringes-press:focus-visible{outline-offset:-4px}
`;

const fragment = `
uniform vec2 finger;
uniform vec2 press;
uniform float preload;
// Stress in a sheet from one force in its plane (Kelvin's solution): xx, yy and xy.
vec3 push(vec2 x, vec2 f, float bearing) {
  float r2 = dot(x, x) + bearing;
  float fx = dot(f, x), a = .34;
  return -vec3(
    a * (2. * f.x * x.x - fx) + 2. * x.x * x.x * fx / r2,
    a * (2. * f.y * x.y - fx) + 2. * x.y * x.y * fx / r2,
    a * (f.x * x.y + f.y * x.x) + 2. * x.x * x.y * fx / r2) / r2;
}
vec2 pin(int i) {
  float mx = min(aspect * .5, .62) - .13;
  return i == 2 ? vec2(aspect * .5, .84) : vec2(aspect * .5 + (i == 0 ? -mx : mx), .19);
}
vec4 paint(vec2 uv) {
  float load = press.x;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 at = vec2(finger.x * aspect, finger.y);
  vec2 middle = (pin(0) + pin(1) + pin(2)) / 3.;
  vec2 way = middle - at;
  way = length(way) < .03 ? vec2(0., -1.) : normalize(way);
  vec2 force = way * load;
  // The pins hold the finger's push, the nearer the pin the more of it.
  float w0 = 1. / (distance(at, pin(0)) + .1), w1 = 1. / (distance(at, pin(1)) + .1), w2 = 1. / (distance(at, pin(2)) + .1);
  float all_ = w0 + w1 + w2;
  // A finger bears on a patch, not a point, so the bands never get finer than you can see.
  vec3 s = push(p - at, force, .0026);
  float share[3] = float[](w0 / all_, w1 / all_, w2 / all_);
  for (int i = 0; i < 3; i++) s += push(p - pin(i), -force * share[i] + normalize(middle - pin(i)) * preload, .0009);
  float order = length(vec2(s.x - s.y, 2. * s.z)) * .17;
  // White light: each colour has its own fringe, and high orders wash out to pale.
  vec3 wave = order * 565. / vec3(625., 535., 460.);
  vec3 lit = sin(PI * wave);
  lit *= lit;
  float keep = exp(-order * .1) * clamp(1.3 - fwidth(order) * 3.2, 0., 1.);
  lit = mix(vec3(.55), lit, keep);
  float dark = step(dot(paper, vec3(.333)), .5);
  vec3 field = vec3(.055, .063, .08) + lit * vec3(.86, .84, .86);
  vec3 c = mix(1. - lit * vec3(.78, .76, .74) - .05, field, dark);
  // Before anything presses, the field is clean.
  float calm = smoothstep(.12, .85, order);
  c = mix(mix(vec3(.93, .937, .945), vec3(.062, .07, .09), dark), c, calm);
  // Gloss on the sheet, a slow band of the room.
  float shine = smoothstep(.16, .0, abs(uv.x * .8 + uv.y * .55 - .95 - .02 * sin(time * .4)));
  c += shine * .035;
  float px = 1. / resolution.y * 1.4;
  for (int i = 0; i < 3; i++) {
    float d = length(p - pin(i));
    c *= 1. - .3 * smoothstep(.075, .025, length(p - pin(i) - vec2(.008, -.012))) * step(.04, d);
    vec3 metal = vec3(.62, .64, .68) + .3 * dot(normalize(p - pin(i) + 1e-4), vec2(-.6, .8)) * smoothstep(.0, .035, d);
    c = mix(c, metal, smoothstep(px, -px, d - .036));
    c = mix(c, vec3(.22, .24, .28), smoothstep(px, -px, abs(d - .016) - .004));
    c = mix(c, vec3(.3, .32, .36), smoothstep(px, -px, abs(d - .036) - .002));
  }
  // Where the finger bears: a soft print, wider the harder it presses.
  float r = .028 + .02 * load;
  float d = length(p - at);
  float on = press.y * smoothstep(.04, .2, load);
  c = mix(c, mix(vec3(.2), vec3(.95), dark), on * smoothstep(px * 2., 0., abs(d - r)) * .7);
  return vec4(c, 1.);
}`;

export interface StressFringesProps extends ComponentProps<'div'> {
  /** How hard a press is. More force, more bands. */
  force?: number;
  /** How tight the pins hold the sheet at rest. */
  grip?: number;
  /** Read out for the sheet you press. */
  label?: string;
}

/** A clear sheet between polarisers. Press it and bands of colour crowd around your finger and the pins. */
export function StressFringes({ force = 1, grip = 0.14, label = 'Press the sheet. Arrow keys move the finger.', className, children, ...props }: StressFringesProps) {
  const box = useRef<HTMLDivElement>(null);
  const data = useMemo(() => ({ finger: [0.5, 0.5], press: [0.34, 0], spring: createSpring(0.34, { bounce: 0.25, duration: 520 }) }), []);
  const held = useRef(false);
  const rest = useRef(0.34);

  const place = (x: number, y: number): void => {
    const element = box.current;
    if (!element) return;
    data.finger[0] = Math.min(1, Math.max(0, x / element.offsetWidth));
    data.finger[1] = Math.min(1, Math.max(0, 1 - y / element.offsetHeight));
  };
  const wake = useFrame(box, (frame) => {
    data.spring.target = (held.current ? 1.6 : rest.current) * force;
    data.press[0] = data.spring.step(frame);
    return !data.spring.resting;
  });
  usePointer(box, ({ x, y, inside }) => {
    // A light finger already shows a little. The first touch is what relaxes the greeting.
    rest.current = inside ? 0.22 : 0;
    data.press[1] = inside ? 1 : 0;
    if (inside) place(x, y);
    wake();
  });
  const hold = useHold({
    onStart: ({ x, y }) => {
      place(x, y);
      held.current = true;
      data.press[1] = 1;
      wake();
    },
    onEnd: () => {
      held.current = false;
      wake();
    },
  });

  return (
    <>
      <Style name="stress-fringes">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-stress-fringes', className)}>
        <Shader fragment={fragment} uniforms={{ finger: data.finger, press: data.press, preload: grip }} still={1} />
        <button
          type="button"
          className="sp-stress-fringes-press"
          aria-label={label}
          {...hold}
          onKeyDown={(event) => {
            const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
            if (!step) return hold.onKeyDown(event);
            event.preventDefault();
            data.finger[0] = Math.min(1, Math.max(0, (data.finger[0] ?? 0.5) + (step[0] ?? 0) * 0.05));
            data.finger[1] = Math.min(1, Math.max(0, (data.finger[1] ?? 0.5) + (step[1] ?? 0) * 0.05));
            rest.current = 0.45;
            data.press[1] = 1;
            wake();
          }}
        />
        {children}
      </div>
    </>
  );
}
