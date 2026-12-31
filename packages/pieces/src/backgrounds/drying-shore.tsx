import type { ComponentProps } from 'react';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-drying-shore{position:relative;isolation:isolate;width:100%;height:100%;background:var(--sp-card);overflow:clip}
.sp-drying-shore canvas{position:absolute;inset:0;z-index:-1}
`;

// A shore has its own colours; only the depth of the night follows the mode.
const sand = 'light-dark(#e6d3ac,#6c614b)';
const wet = 'light-dark(#92714b,#3a3122)';
const sea = 'light-dark(#1d6f86,#0e4356)';
const shallow = 'light-dark(#7cc0bb,#2c7a80)';
const foam = 'light-dark(#fffdf8,#e2eff0)';
const sky = 'light-dark(#cfe6f4,#86a6c6)';

const fragment = `
uniform vec3 sand, wet, sea, shallow, foam, sky;
uniform float reach, period;
const float SHORE = .15;
// Distance to the nearest and second nearest of scattered points: the walls between them are foam and light.
float walls(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float one = 8., two = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), o = .5 + .38 * sin(t + TAU * hash2(i + g));
    float d = length(g + o - f);
    if (d < one) { two = one; one = d; } else two = min(two, d);
  }
  return two - one;
}
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = time + period * 6.;
  float h = uv.y - SHORE - .012 * sin(p.x * 5. + time * 1.3);
  float up = period * .4, down = period * .85;
  float age = 99., depth = -h, surf = 0., wrack = 0.;
  float now = floor(t / period);
  for (int i = 0; i < 8; i++) {
    float k = now - float(i);
    float tau = t - k * period;
    // Every wave has its own strength and its own ragged edge.
    float r = reach * (.55 + .55 * hash(vec2(k, 3.)))
      + .11 * (noise(vec2(p.x * 2.3 + k * 17., k)) - .5) + .035 * (noise(vec2(p.x * 8., k * 3.1)) - .5);
    float front = tau < up ? r * (1. - pow(1. - tau / up, 2.)) : r * (1. - pow((tau - up) / down, 2.));
    if (h < r) {
      float left = up + down * sqrt(clamp(1. - h / r, 0., 1.));
      if (tau > left) age = min(age, tau - left);
    }
    float d = front - h;
    if (d > 0. && tau < up + down) {
      depth = max(depth, d);
      float going = smoothstep(up, up + down * .7, tau);
      float edgeFoam = smoothstep(.026 - .016 * going, .003, d) * (1. - going * .55);
      // Bubbles in a lace that opens into bigger holes as the wave goes back.
      vec2 q = p * mix(27., 15., going) + vec2(noise(p * 15.), noise(p * 15. + 4.) - front * 8.) * 2.4 + k * 3.;
      float trail = smoothstep(.12 + .3 * noise(q * .7), .02, walls(q, time * .6)) * exp(-d * mix(13., 24., going)) * (1. - going) * smoothstep(.2, .6, noise(p * 7. + k));
      surf = max(surf, max(edgeFoam, trail * .9));
    }
    // What the wave left where it turned: a line of froth that breaks up.
    if (tau > up) wrack = max(wrack, smoothstep(.009, .001, abs(h - r)) * smoothstep(.25, .75, noise(p * 34. + k)) * exp(-(tau - up) * .32));
  }

  // Sand: broad tone, ripples, grain and a few pebbles.
  float ripple = sin((h + noise(p * vec2(3., 6.)) * .09) * 120.) * smoothstep(.45, .1, h);
  float grain = hash(floor(gl_FragCoord.xy / 1.5)) - .5;
  vec3 dry = sand * (1. + (fbm(p * 4.) - .5) * .12 + grain * .09 + ripple * .02);
  vec2 cell = floor(p * 14.), at = fract(p * 14.) - .2 - hash2(cell) * .6;
  float here = step(.86, hash(cell + 5.));
  float size = .07 + .1 * hash(cell + 2.);
  dry *= 1. - here * .25 * smoothstep(size + .12, size, length(at * vec2(1., 1.5) + vec2(-.09, .09)));
  float stone = here * smoothstep(size + .03, size - .03, length(at * vec2(1., 1.4)));
  dry = mix(dry, mix(wet, foam, hash(cell + 8.) * .6) * (1. - at.y), stone);

  // Higher sand drains sooner, so the dark band dries from the top, in patches.
  float keeps = mix(10., 3.2, clamp(h / reach, 0., 1.));
  float patchy = fbm(p * 6.5) + .35 * noise(p * 17.);
  float damp = age > 90. ? 0. : 1. - smoothstep(-.06, .06, age / keeps - 1. + (patchy - .66) * 1.5);
  vec3 dark = wet * (1. + grain * .07 + ripple * .05 - stone * .2) * (1. + (fbm(p * 4.) - .5) * .1);
  vec3 c = mix(dry, dark, damp);
  // A film of water stays on top for a moment and mirrors the sky.
  float gloss = exp(-age * .9) * damp;
  float mirror = .35 + .65 * smoothstep(.2, .85, noise(p * vec2(2.2, 13.) + vec2(0., time * .15)));
  c = mix(c, sky, gloss * mirror * .72);
  c += sky * gloss * smoothstep(.84, .98, noise(p * vec2(70., 160.) + time * .5)) * mirror * .4;

  if (depth > 0.) {
    float deep = smoothstep(0., .3, depth);
    vec3 water = mix(shallow, sea, deep);
    c = mix(c, water, .4 + .58 * smoothstep(0., .16, depth));
    float caustic = smoothstep(.3, .0, walls(p * 11. + vec2(noise(p * 10. + time * .4), noise(p * 10. + 3. - time * .3)) * 2.6, time));
    c = mix(c, foam, caustic * .1 * (1. - deep) * smoothstep(0., .05, depth));
    // Swell further out, already on its way in.
    float swell = sin(uv.y * 34. + noise(p * vec2(2.5, 4.)) * 4. + time * 2.1);
    c = mix(c, sea * .72, smoothstep(.1, 1., swell) * .28 * deep);
    c = mix(c, shallow, smoothstep(.82, 1., -swell) * noise(p * 12. + time * .5) * .4 * deep);
  } else {
    // The lip of water casts a thin shadow on the sand ahead of it.
    c *= 1. - .14 * smoothstep(-.014, 0., depth);
  }
  c = mix(c, foam, max(surf, wrack * .75) * .95);
  return vec4(c, 1.);
}`;

export interface DryingShoreProps extends ComponentProps<'div'> {
  /** How far up the beach a strong wave runs, as part of the height. */
  reach?: number;
  /** Seconds between two waves. */
  period?: number;
  /** How fast time goes. */
  speed?: number;
}

/** Waves run up a beach and pull back. The sand they leave is dark and glossy, and dries in patches from the top down. */
export function DryingShore({ reach = 0.62, period = 4.2, speed = 1, className, children, ...props }: DryingShoreProps) {
  return (
    <>
      <Style name="drying-shore">{css}</Style>
      <div {...props} className={classes('sp sp-drying-shore', className)}>
        <Shader fragment={fragment} uniforms={{ sand, wet, sea, shallow, foam, sky, reach, period }} speed={speed} still={5.4} sharpness={1} />
        {children}
      </div>
    </>
  );
}
