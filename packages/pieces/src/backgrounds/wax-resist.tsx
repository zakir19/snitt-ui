'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-wax-resist{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#f2ecdf,#d6cebc);overflow:clip}
.sp-wax-resist canvas{position:absolute;inset:0;z-index:-1}
`;

/** Seconds until the dye is everywhere and the last crack has drunk. */
const DONE = 8;

const fragment = `
uniform vec3 cloth, dye;
uniform float repeat;
// When the dye gets to a shape that the wax closes off: later the further it is from the corner it comes from.
float arrives(vec2 centre, vec2 p) {
  vec2 way = centre - vec2(-.4, 1.35) * repeat;
  float far = length(way);
  float soak = dot(p - centre, way / far) + .5 * length(p - centre);
  return .2 + (far / repeat - .66) * 1.7 + hash(floor(centre * 8.)) * .45 + (soak + .42) * .72 + (noise(p * 7.) - .5) * .42 + (noise(p * 23.) - .5) * .12;
}
// Distance to the nearest and second nearest of scattered points: the walls between them are where wax cracks.
float walls(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float one = 8., two = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    float d = length(g + hash2(i + g) - f);
    if (d < one) { two = one; one = d; } else two = min(two, d);
  }
  return two - one;
}
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y) * repeat;
  vec2 px = uv * resolution / resolution.y * 360.;
  // A hand draws the wax, so no line is quite true.
  vec2 h = p + vec2(noise(p * 3.1), noise(p * 3.1 + 5.)) * .045 - .022;
  float unit = 360. / repeat;
  // Four petals to a square: where two circles of neighbouring corners overlap.
  vec2 cell = floor(h), f = h - cell;
  float ring = 9.;
  vec2 sum = vec2(0.);
  float inside = 0.;
  for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) {
    vec2 at = vec2(x, y);
    float d = length(f - at) - .707;
    ring = min(ring, abs(d));
    if (d < 0.) { sum += cell + at; inside += 1.; }
  }
  vec2 centre = inside > 0. ? sum / inside : cell + .5;
  float wax = ring - .034 - (noise(p * 19.) - .5) * .014;
  // In each petal two seeds, at each corner a flower of dots.
  if (inside > 1.5) {
    vec2 q = h - centre;
    bool flat_ = abs(fract(centre.y + .5) - .5) < .25;
    q = flat_ ? q : q.yx;
    wax = min(wax, length(vec2(q.x * .45, q.y) - vec2(sign(q.x) * .05, 0.)) - .032);
  } else {
    vec2 q = h - centre;
    float a = (floor(atan(q.y, q.x) / (TAU / 8.)) + .5) * TAU / 8.;
    wax = min(wax, length(q - .14 * vec2(cos(a), sin(a))) - .03);
    wax = min(wax, length(q) - .055);
  }
  // The corner is already in the bath when you first see it.
  float t = time * 1.15 + .95 - arrives(centre, p);
  float wet = smoothstep(0., .14, t);
  float kept = smoothstep(-.6, .6, wax * unit);
  // Weave, and dye that takes unevenly.
  float weave = (noise(vec2(px.x * .9, px.y * .16)) + noise(vec2(px.x * .16, px.y * .9)) - 1.) * .11 + (hash(floor(px)) - .5) * .05;
  float mottle = fbm(p * 2.6) - .5;
  vec3 ink_ = dye * (1. + mottle * .5 + weave * 1.4);
  // Fresh dye is light and darkens as it takes. It gathers against the wax and at the front.
  ink_ = mix(mix(ink_, cloth, .42), ink_, smoothstep(0., 1.4, t));
  ink_ *= 1. - .34 * exp(-max(wax, 0.) * unit * .22) * smoothstep(0., .7, t);
  ink_ = mix(ink_, dye * .42, smoothstep(.3, .0, t) * wet * .8);
  vec3 c = cloth * (1. + weave * .6);
  c = mix(c, ink_, wet * kept);
  // Ahead of the front the cloth darkens a little, damp before it is dyed.
  c = mix(c, mix(cloth, dye, .2), smoothstep(-.3, 0., t) * (1. - wet) * kept);
  // Once wet, the wax shows as a warm yellow skin, and the dye finds its cracks.
  float soaked = smoothstep(.1, 1., t);
  c = mix(c, c * vec3(.99, .95, .84), soaked * (1. - kept) * .7);
  vec2 q = p * 6.5 + vec2(noise(p * 11.), noise(p * 11. + 3.)) * 1.1;
  float crack = smoothstep(.055, .012, walls(q)) * smoothstep(.34, .66, noise(p * 2.6 + 11.));
  float crept = smoothstep(0., .5, t - .9 - noise(p * 5.) * 2.2);
  float hair = smoothstep(.05, .0, walls(q * 2.7 + 7.)) * .5 * smoothstep(.55, .75, noise(p * 6.));
  c = mix(c, mix(dye, cloth, .12), max(crack, hair) * crept * (1. - kept));
  return vec4(c, 1.);
}`;

export interface WaxResistProps extends ComponentProps<'div'> {
  /** Colour of the dye bath. Any CSS colour. */
  color?: string;
  /** How many squares of the pattern stand on top of each other. */
  repeat?: number;
}

/** Dye creeps over cloth that already carries invisible wax lines. It stops at each one, then finds the cracks. */
export function WaxResist({ color = 'light-dark(#1f3f8f,#25478f)', repeat = 3.4, className, children, ...props }: WaxResistProps) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  // Once the cloth is dyed there is nothing left to draw.
  useFrame(box, ({ time, still }) => {
    if (still || time < DONE) return;
    setDone(true);
    return false;
  });
  return (
    <>
      <Style name="wax-resist">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-wax-resist', className)}>
        <Shader fragment={fragment} uniforms={{ dye: color, cloth: 'light-dark(#f2ecdf,#d9d1bf)', repeat }} speed={done ? 0 : 1} still={20} />
        {children}
      </div>
    </>
  );
}
