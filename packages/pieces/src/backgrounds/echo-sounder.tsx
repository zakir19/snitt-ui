import type { ComponentProps } from 'react';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-echo-sounder{position:relative;isolation:isolate;width:100%;height:100%;background:var(--sp-card);overflow:clip}
.sp-echo-sounder canvas{position:absolute;inset:0;z-index:-1}
.sp-echo-sounder-depth{position:absolute;inset-inline-start:8px;translate:0 -100%;padding:0 3px;border-radius:3px;background:var(--sp-card);color:var(--sp-quiet);font-size:12px;font-variant-numeric:tabular-nums;line-height:1.35}
`;

const fragment = `
uniform float rate, fish;
float bed(float x) {
  return .64 + (noise(vec2(x / 190., 1.)) - .5) * .42 + (noise(vec2(x / 47., 4.)) - .5) * .09 + (noise(vec2(x / 13., 8.)) - .5) * .018;
}
float hard(float x) { return smoothstep(.42, .6, noise(vec2(x / 165. + 2.3, 9.))); }
vec4 paint(vec2 uv) {
  float tall = 360.;
  vec2 px = vec2(uv.x * aspect, 1. - uv.y) * tall;
  float pen = aspect * tall - 30.;
  float run = time * rate;
  // The paper moves, the stylus does not: what is printed keeps its place on the paper.
  float X = floor((px.x + run) / 2.) * 2.;
  float y = px.y / tall;
  vec3 c = card;
  float paperX = px.x + run;
  float grid = step(abs(fract(y * 5. + .5) - .5) * tall / 5., .5);
  float dash = step(abs(mod(paperX, 90.) - 45.), .5) * step(mod(px.y, 7.), 3.);
  c = mix(c, ink, max(grid * .11, dash * .11));
  float head = pen - px.x;
  if (head > 0.) {
    float wet = 1. + .25 * exp(-head / 14.);
    vec2 cell = floor(vec2(paperX, px.y) / 2.);
    float grain = hash(cell), coarse = noise(vec2(paperX / 5., px.y / 3.));
    float d = (y - bed(X)) * tall;
    float h = hard(X);
    float mark = 0.;
    if (d > -1.) {
      // Hard ground sends a thin sharp echo, soft mud a thick grainy one.
      float deep = mix(52., 9., h);
      float body = smoothstep(deep, deep * mix(.1, .75, h), d + (coarse - .5) * mix(30., 3., h));
      float speck = step(grain, mix(.28 + .72 * body, 1., h));
      mark = body * speck * mix(.82, 1., h);
      mark = max(mark, smoothstep(-1., 1., d) * smoothstep(mix(5., 4., h) + 1., 3., d));
      // Under it the sounder still hears a little, fading with depth.
      mark = max(mark, step(grain, .14 * exp(-d / 70.)) * .6);
      // A hard bottom rings twice: the same shape again, twice as deep.
      float again = (y - bed(X) * 1.42) * tall;
      mark = max(mark, h * smoothstep(0., 2., again) * smoothstep(9., 3., again) * step(grain, .5) * .55);
    }
    // Clutter just under the boat.
    mark = max(mark, step(grain, .7 * exp(-px.y / 9.)) * step(.35, noise(vec2(paperX / 9., px.y / 4.))) * .8);
    mark = max(mark, step(px.y, 2.) * .8);
    // Plankton layer, hardly there.
    float layer = exp(-pow((y - .27 - (noise(vec2(X / 230., 14.)) - .5) * .14) * 24., 2.));
    mark = max(mark, step(grain, layer * .2 * smoothstep(.4, .7, noise(vec2(X / 120., 2.)))) * .45);
    c = mix(c, ink, clamp(mark * .86 * wet, 0., 1.));
    // Shoals: every fish that passes under the beam draws an arch.
    float shoal = 0.;
    float block = floor(X / 190.);
    for (float b = block - 1.; b <= block + 1.; b++) {
      if (hash(vec2(b, 21.)) > .7) continue;
      float mid = (b + .2 + .6 * hash(vec2(b, 5.))) * 190.;
      float level = (.3 + .2 * hash(vec2(b, 6.))) * tall;
      level = min(level, (bed(mid) - .1) * tall);
      for (int i = 0; i < 3; i++) {
        vec2 spread = hash2(vec2(b, float(i))) - .5;
        // Printed on the same coarse dots as the floor.
        vec2 q = vec2(X - mid - spread.x * 120., floor(px.y / 2.) * 2. - level - spread.y * 54.);
        float w = 15. + 9. * hash(vec2(i, b));
        float along = abs(q.x) / w;
        if (along >= 1.) continue;
        // A fish coming into the beam and out again is further off at both ends, so its
        // echo climbs, peaks and falls: a steep arch, solid on top and breaking up in the legs.
        float arch = abs(q.y - q.x * q.x / (w * .85));
        float thick = mix(4.2, 1.4, sqrt(along));
        shoal = max(shoal, step(arch, thick) * step(grain, 1.15 - along * along * .9));
      }
    }
    c = mix(c, tone, shoal * fish * clamp(wet, 0., 1.));
  }
  // The stylus, and the mark it is burning right now.
  float here = bed(floor((pen + run) / 2.) * 2.) * tall;
  c = mix(c, tone, smoothstep(1.4, .4, abs(px.x - pen)) * .75);
  float spot = length(px - vec2(pen, here + 2.));
  c = mix(c, tone, smoothstep(5.5, 4.2, spot));
  c = mix(c, card, smoothstep(2.6, 1.6, spot));
  return vec4(c, 1.);
}`;

export interface EchoSounderProps extends ComponentProps<'div'> {
  /** How fast the paper creeps, in pixels a second. */
  speed?: number;
  /** Depth at the foot of the chart, in metres. */
  range?: number;
  /** How strongly the fish show, from 0 to 1. */
  fish?: number;
}

/** An echo sounder printing the sea floor. Rock comes out thin and sharp, mud thick and grainy, fish as arches. */
export function EchoSounder({ speed = 34, range = 50, fish = 1, className, children, ...props }: EchoSounderProps) {
  return (
    <>
      <Style name="echo-sounder">{css}</Style>
      <div {...props} className={classes('sp sp-echo-sounder', className)}>
        <Shader fragment={fragment} uniforms={{ rate: speed, fish }} still={14} />
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className="sp-echo-sounder-depth" aria-hidden="true" style={{ top: `${step * 20}%` }}>
            {(range / 5) * step} m
          </span>
        ))}
        {children}
      </div>
    </>
  );
}
