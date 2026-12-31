import type { ComponentProps } from 'react';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-record-grooves{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#d9d3c7,#1d1b19);overflow:clip}
.sp-record-grooves canvas{position:absolute;inset:0;z-index:-1}
`;

const fragment = `
uniform vec3 deck, label;
uniform float rpm;
float bar(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a, ap = p - a;
  return length(ap - ab * clamp(dot(ap, ab) / dot(ab, ab), 0., 1.));
}
vec4 paint(vec2 uv) {
  vec2 p = (uv - .5) * vec2(aspect, 1.);
  float px = 1. / resolution.y * 1.2;
  float R = min(.64, max(.47, aspect * .56));
  float spin = time * rpm / 60. * TAU;
  // Pressed a touch off centre, so everything on the disc breathes once a turn.
  vec2 off = .007 * vec2(cos(spin), -sin(spin));
  float r = length(p - off), a = atan(p.y - off.y, p.x - off.x);
  float on = a + spin;
  vec3 c = deck * (1. - .1 * length(uv - .5)) + (hash(floor(uv * resolution / 2.)) - .5) * .025;
  c *= 1. - .34 * smoothstep(R + .09, R - .02, length(p - vec2(.018, -.026)));
  if (r < R + px) {
    // Fine grooves, each catching the light a little differently.
    float fine = noise(vec2(r * 330., .5)) - .5;
    float broad = noise(vec2(r * 46., 3.)) - .5;
    // The warp: the two wedges of light lean one way and back once each turn.
    float lean = .17 * sin(spin) + .06 * sin(spin * 2. + r * 9.);
    float facing = a - 2.1 - lean * smoothstep(.1, R, r);
    float wedge = pow(abs(cos(facing)), 26.), core = pow(abs(cos(facing)), 160.);
    vec3 v = vec3(.035, .034, .038) + fine * .03 + broad * .012;
    vec3 tint = mix(vec3(1., .86, .68), vec3(.68, .82, 1.), smoothstep(-.25, .25, sin(facing)));
    float grain = clamp(.72 + fine * 1.5 + broad * .7, 0., 1.6);
    v += tint * (wedge * .24 + core * .26) * grain;
    v += tint * pow(abs(cos(facing - 1.57)), 12.) * .035 * grain;
    // The quiet bands between tracks run in the same circles, a shade off.
    float band = 0., lip = 0.;
    for (int i = 0; i < 4; i++) {
      float at = R * (.5 + float(i) * .122 + .012 * hash(vec2(i, 2.)));
      float d = abs(r - at - .006 * sin(on));
      band = max(band, smoothstep(.0052 + px, .0052, d));
      lip = max(lip, smoothstep(px * 1.6, 0., abs(d - .0058)));
    }
    v = mix(v, vec3(.018) + tint * wedge * .07, band);
    v += tint * lip * (.05 + wedge * .55);
    // Dust and one scratch go round with the record and flare as they cross the light.
    vec2 flat_ = vec2(cos(on), sin(on)) * r;
    vec2 cell = floor(flat_ * 26.);
    float speck = step(.965, hash(cell)) * smoothstep(px * 2.2, 0., length(flat_ - (cell + .3 + .4 * hash2(cell)) / 26.));
    float scratch = smoothstep(px, 0., abs(flat_.y - .23 * flat_.x * flat_.x - .27)) * smoothstep(.1, .0, abs(flat_.x - .16) - .1);
    v += (speck * (.18 + wedge * .8) + scratch * (.04 + wedge * .5));
    // Rim and dead wax.
    v += smoothstep(px * 2., 0., abs(r - R + .006)) * (.1 + wedge * .4) * tint;
    v = mix(v, vec3(.03) + tint * wedge * .12, smoothstep(R * .42 + px, R * .42, r));
    float L = R * .32;
    if (r < L + px) {
      vec3 paperish = label * (1. + (noise(flat_ * 90.) - .5) * .09);
      vec3 white = vec3(.97, .95, .9);
      float ring = smoothstep(px, 0., abs(r - L * .9) - .0018) + smoothstep(px, 0., abs(r - L * .26) - .0015);
      // Lines of small print, too small to read, and the maker's two peaks.
      float line_ = 0.;
      for (int i = 0; i < 2; i++) {
        float at = L * (.74 - float(i) * .14);
        float word = step(.4, hash(vec2(floor(on * (26. - float(i) * 6.)), i))) * step(.35, sin(on - float(i)));
        line_ = max(line_, smoothstep(px, 0., abs(r - at) - .0032) * word);
      }
      vec2 q = flat_ / L - vec2(0., -.52);
      float peaks = max(min(q.y - .26 + abs(q.x + .12) * 1.1, q.y - .16 + abs(q.x - .15) * 1.1), -q.y - .02);
      peaks = min(peaks, max(abs(q.y + .1) - .025, abs(q.x) - .42));
      paperish = mix(paperish, white, max(ring * .8, line_ * .9));
      paperish = mix(paperish, white, smoothstep(.015, -.015, peaks));
      v = mix(v, paperish * (.93 + .12 * wedge), smoothstep(L + px, L - px, r));
    }
    v = mix(v, vec3(.75, .76, .78) * (.7 + .4 * dot(normalize(p + 1e-4), vec2(-.6, .8))), smoothstep(px, -px, length(p) - .013));
    c = mix(c, v, smoothstep(R + px, R - px, r));
  }
  // The arm, riding the same warp.
  vec2 pivot = vec2(min(aspect * .5 - .075, R * .96), .385);
  float ride = .007 * sin(spin);
  vec2 elbow = pivot + vec2(.012 + ride * .3, -.34);
  vec2 tip = vec2(R * .56, -R * .53) + off * 1.3;
  tip.x = min(tip.x, pivot.x - .09);
  tip.y += ride;
  float arm = min(bar(p, pivot, elbow), bar(p, elbow, tip));
  float shell = bar(p, tip, tip + normalize(tip - elbow) * .075) - .019;
  float shade = min(min(bar(p - vec2(.022, -.036), pivot, elbow), bar(p - vec2(.022, -.036), elbow, tip)) - .008, shell - .0);
  c *= 1. - .3 * smoothstep(.02, -.004, shade);
  c = mix(c, vec3(.72, .73, .76) + .28 * smoothstep(.007, .0, abs(arm - .004)), smoothstep(px, -px, arm - .0085));
  c = mix(c, vec3(.14, .14, .15) + .25 * smoothstep(.008, .0, abs(shell + .011)), smoothstep(px, -px, shell));
  c = mix(c, vec3(.34, .35, .37), smoothstep(px, -px, length(p - pivot) - .052));
  c = mix(c, vec3(.78, .79, .82) + .2 * dot(normalize(p - pivot + 1e-4), vec2(-.6, .8)), smoothstep(px, -px, length(p - pivot) - .03));
  return vec4(c, 1.);
}`;

export interface RecordGroovesProps extends ComponentProps<'div'> {
  /** Turns a minute. Slow is calm, 33 is the real thing. */
  rpm?: number;
  /** Colour of the label in the middle. Any CSS colour. */
  color?: string;
}

/** A turning record close up. Two wedges of light stand still and sway once a turn because the disc is a little warped. */
export function RecordGrooves({ rpm = 22, color = 'var(--sp-tone)', className, children, ...props }: RecordGroovesProps) {
  return (
    <>
      <Style name="record-grooves">{css}</Style>
      <div {...props} className={classes('sp sp-record-grooves', className)}>
        <Shader fragment={fragment} uniforms={{ deck: 'light-dark(#d9d3c7,#26231f)', label: color, rpm }} still={2} />
        {children}
      </div>
    </>
  );
}
