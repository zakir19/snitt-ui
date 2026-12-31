'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-glaze-run{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#e6dcc6,#c3b79d);overflow:clip}
.sp-glaze-run canvas{position:absolute;inset:0;z-index:-1}
`;

/** Seconds until the last drip has set. */
const DONE = 7.5;

const fragment = `
uniform vec3 pale, dark, rust;
uniform float run;
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
// Rings left by the potter's fingers, a little uneven. 1 on a crest.
float ridge(vec2 p) {
  float y = p.y * 9.5 + noise(vec2(p.x * 2.2, p.y * 3.)) * .7 + noise(vec2(p.x * .7, p.y * 7.)) * .9;
  return pow(.5 + .5 * cos(y * TAU), 5.);
}
// Distance to the edge of the dark glaze, negative inside. p.y counts downwards from the rim.
float glaze(vec2 p) {
  float t = 1. - pow(1. - clamp(time / 2.6, 0., 1.), 3.);
  float line_ = t * run * (.37 + .09 * noise(vec2(p.x * 3.3, 1.)) + .035 * noise(vec2(p.x * 11., 4.)) + .03);
  float d = (p.y - line_ + .012 * ridge(p)) * .9;
  float gap = .19;
  float first = floor(p.x / gap);
  for (float i = first - 1.; i <= first + 1.; i++) {
    if (hash(vec2(i, 2.)) < .14) continue;
    float x = (i + .2 + .6 * hash(vec2(i, 3.))) * gap;
    float w = .031 + .027 * hash(vec2(i, 5.));
    // Heavy drips start late, run long and stop with a swelling.
    float go = clamp((time - .5 - 1.6 * hash(vec2(i, 7.))) / (2.8 + 2. * hash(vec2(i, 9.))), 0., 1.);
    float eased = 1. - pow(1. - go, 2.4);
    float len = (.11 + .52 * pow(hash(vec2(i, 11.)), 1.4)) * run * eased;
    float top = line_ - .08, tip = line_ + len;
    float s = clamp((p.y - top) / max(tip - top, .001), 0., 1.);
    float wide = mix(w * 1.7, w * .56, smoothstep(0., .55, s));
    wide = mix(wide, w * (1. + .12 * eased), smoothstep(.72, 1., s));
    float wobble = sin(p.y * 23. + i * 4.) * .005;
    float drip = length(vec2(p.x - x - wobble, p.y - mix(top, tip, s))) - wide;
    d = smin(d, drip, .045);
  }
  return d;
}
vec4 paint(vec2 uv) {
  vec2 p = vec2((uv.x - .5) * aspect, 1. - uv.y);
  // The side of a pot: it turns away towards both edges.
  float round_ = (uv.x - .5) * 2.;
  vec2 q = vec2(asin(clamp(round_ * .86, -1., 1.)) / .86 * aspect * .5, p.y + .026 * round_ * round_);
  float px = 1.3 / resolution.y;
  float d = glaze(q);
  float rg = ridge(q);
  float slope = (ridge(q + vec2(0., .006)) - ridge(q - vec2(0., .006))) * .5;
  float light = dot(normalize(vec3(round_ * .8, .25, sqrt(1. - round_ * round_ * .64))), normalize(vec3(-.45, .5, .75)));
  // Pale glaze: speckled, warm where the rings push through it.
  vec3 under = pale * (1. + (fbm(q * 9.) - .5) * .09);
  under = mix(under, rust, rg * .16 + smoothstep(.62, .9, noise(q * 75.)) * .28);
  vec2 cell = floor(q * 70.);
  float fleck = smoothstep(.2, .08, length(fract(q * 70.) - .25 - .5 * hash2(cell)));
  under = mix(under, dark, fleck * step(.82, hash(cell + 3.)) * .6);
  under *= .72 + .36 * light + slope * .35;
  // The lip of the dark glaze throws a shadow just below itself.
  under *= 1. - .34 * smoothstep(.034, 0., glaze(q - vec2(.007, .016))) * step(0., d);
  vec3 c = under;
  if (d < px * 2.) {
    float depth = clamp(-d / .045, 0., 1.);
    float bead = 1. - smoothstep(.0, .028, -d);
    vec3 over = dark * (1. + (fbm(q * vec2(16., 4.)) - .5) * .5);
    // Thin on the crests and at the very edge, it breaks to rust.
    float thin = rg * (.95 - .5 * smoothstep(.16, .4, q.y)) * smoothstep(.1, .75, noise(q * vec2(5., 9.)) + .25) + (noise(q * vec2(60., 12.)) - .5) * .5 * rg;
    over = mix(over, rust, clamp(thin, 0., 1.) * .85 * (1. - bead * .7));
    over = mix(over, rust, smoothstep(.012, .002, -d) * .55);
    over = mix(over, over * .55, smoothstep(0., .03, depth * .03) * smoothstep(.0, 1., depth) * .25);
    over *= .66 + .5 * light + slope * .3;
    // Wet shine: the window in the glaze, and a bright rim on every fat edge.
    vec2 n = normalize(vec2(glaze(q + vec2(.004, 0.)) - d, glaze(q + vec2(0., .004)) - d) + 1e-5);
    float lip = exp(-pow((-d - .011) / .006, 2.));
    over += lip * pow(max(dot(n, normalize(vec2(-.6, .8))), 0.), 3.) * .55;
    over += lip * pow(max(dot(n, normalize(vec2(.3, -1.))), 0.), 4.) * .16;
    float pane = smoothstep(.2, .0, abs(round_ + .46 + (noise(q * 4.) - .5) * .08));
    over += vec3(.82, .88, 1.) * pane * pane * (.2 + .12 * smoothstep(.2, 1., rg) + .06 * noise(q * 40.));
    over += smoothstep(.09, .0, abs(round_ - .62)) * .07;
    c = mix(c, over, smoothstep(px, -px, d));
  }
  c *= 1. - .3 * pow(abs(round_), 4.);
  return vec4(c, 1.);
}`;

export interface GlazeRunProps extends ComponentProps<'div'> {
  /** Colour of the glaze that runs. Any CSS colour. */
  color?: string;
  /** Colour it breaks to where it is thin. */
  breaking?: string;
  /** How far the glaze runs down. 1 is about half way. */
  run?: number;
}

/** A dark glaze slides down the side of a pot, breaks thin over the throwing rings and stops in fat drips. */
export function GlazeRun({ color = '#1b2f55', breaking = '#a8602c', run = 1, className, children, ...props }: GlazeRunProps) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  useFrame(box, ({ time, still }) => {
    if (still || time < DONE) return;
    setDone(true);
    return false;
  });
  return (
    <>
      <Style name="glaze-run">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-glaze-run', className)}>
        <Shader fragment={fragment} uniforms={{ dark: color, rust: breaking, pale: 'light-dark(#e8dec8,#c9bda2)', run }} speed={done ? 0 : 1} still={DONE} />
        {children}
      </div>
    </>
  );
}
