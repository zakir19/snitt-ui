'use client';

import { useMemo, useRef, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { usePointer } from '../kit/pointer.ts';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-frost-ferns{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#dbe7ef,#152338);overflow:clip;touch-action:pan-y}
.sp-frost-ferns canvas{position:absolute;inset:0;z-index:-1}
`;

/** Warm spots the glass remembers: across, up and how warm. */
const KEPT = 18;

const fragment = `
uniform float warm[${KEPT * 3}];
uniform float radius, creep;
uniform vec3 high, low, snow, pine, glow;
// One fern of ice: a curved spine, side blades at a slant, and small blades on those.
float fern(vec2 q, float len, float seed) {
  if (q.x < -.02 || q.x > len || abs(q.y) > len * .42) return 0.;
  float px = 1.3 / resolution.y;
  float t = q.x / len;
  float spine = smoothstep(px, -px * .5, abs(q.y) - .0055 * (1. - t) - .0004);
  float side = sign(q.y), v = abs(q.y);
  float u = q.x - v * .62;
  float space = .027;
  float k = floor(u / space);
  if (k < 0.) return spine;
  float root = (k + .5) * space;
  float long_ = (len - root) * (.3 + .22 * hash(vec2(k + seed, side)));
  float along = v * 1.18;
  if (along > long_) return spine;
  float across = (u - root) * .85;
  float left = 1. - along / long_;
  float blade = smoothstep(px, -px * .5, abs(across) - .003 * left - .0003);
  float w = along - abs(across) * .7;
  float k2 = floor(w / .011);
  float c2 = w - (k2 + .5) * .011;
  float reach = (long_ - (k2 + .5) * .011) * .26;
  float tiny = k2 < 0. || abs(across) > reach ? 0. : smoothstep(px, -px * .5, abs(c2) - .0014 * (1. - abs(across) / max(reach, .001)));
  return max(spine, max(blade, tiny * .8));
}
vec3 outside(vec2 uv, float soft_) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec3 c = mix(low, high, smoothstep(.2, 1., uv.y));
  float hill = .34 + .1 * noise(vec2(p.x * 2.4, 2.)) - p.x * .03;
  c = mix(c, mix(snow, high, .35), smoothstep(soft_, -soft_, uv.y - hill - .08 - .05 * noise(vec2(p.x * 4., 7.))));
  for (int i = 0; i < 7; i++) {
    float x = hash(vec2(i, 3.)) * aspect, base = .24 + .08 * hash(vec2(i, 5.)), tall = .16 + .18 * hash(vec2(i, 8.));
    float h = (p.y - base) / tall;
    float half_ = .34 * tall * (1. - h) * (.7 + .3 * fract(-h * 5.));
    if (h > -.1) c = mix(c, pine, smoothstep(soft_, -soft_, abs(p.x - x) - half_) * step(h, 1.));
  }
  c = mix(c, snow, smoothstep(soft_, -soft_, uv.y - hill + .08));
  // One cabin with the light on.
  vec2 h = p - vec2(aspect * .5, .34);
  float walls_ = max(abs(h.x) - .085, abs(h.y) - .05);
  float roof = max(h.y - .12 + abs(h.x) * .75, .048 - h.y);
  c = mix(c, pine * .75, smoothstep(soft_, -soft_, min(walls_, roof)));
  c = mix(c, snow, smoothstep(soft_, -soft_, max(roof, .1 - h.y + abs(h.x) * .75)));
  float win = max(abs(abs(h.x) - .036) - .018, abs(h.y + .006) - .022);
  c = mix(c, glow, smoothstep(soft_, -soft_, win));
  c += glow * exp(-dot(h, h) * 40.) * .22;
  return c;
}
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  float grown = clamp(.45 + time * creep * .14, 0., 1.);
  float ice = 0., shade = 0.;
  for (int i = 0; i < 18; i++) {
    float f = float(i);
    float round_ = (f + .5 + .6 * (hash(vec2(f, 1.)) - .5)) / 18. * 2. * (aspect + 1.);
    vec2 o; float a;
    if (round_ < aspect) { o = vec2(round_, 0.); a = PI * .5; }
    else if (round_ < aspect + 1.) { o = vec2(aspect, round_ - aspect); a = PI; }
    else if (round_ < 2. * aspect + 1.) { o = vec2(2. * aspect + 1. - round_, 1.); a = -PI * .5; }
    else { o = vec2(0., 2. * (aspect + 1.) - round_); a = 0.; }
    a += (hash(vec2(f, 2.)) - .5) * 1.7;
    vec2 q = vec2(dot(p - o, vec2(cos(a), sin(a))), dot(p - o, vec2(-sin(a), cos(a))));
    q.y -= (hash(vec2(f, 4.)) - .5) * 1.5 * q.x * q.x;
    float len = (.24 + .3 * hash(vec2(f, 6.))) * smoothstep(0., 1., grown * 1.5 - .5 * hash(vec2(f, 9.)));
    ice = max(ice, fern(q, len, f * 17.));
    shade = max(shade, fern(q + vec2(-.004, .006), len, f * 17.));
  }
  // Where the glass is warm the ice is gone, and it grows back from the rim in needles.
  float needles = (noise(p * 55.) - .5) * .045 + (noise(vec2(atan(p.y, p.x) * 3., length(p) * 20.)) - .5) * .02 + (noise(p * 17.) - .5) * .05;
  float open = -1.;
  for (int i = 0; i < ${KEPT}; i++) {
    float heat = warm[i * 3 + 2];
    if (heat <= 0.) continue;
    float r = radius * smoothstep(0., .75, heat);
    open = max(open, r - length(p - vec2(warm[i * 3] * aspect, warm[i * 3 + 1])) + needles * (1.5 - heat));
  }
  float clear_ = smoothstep(-.008, .008, open);
  float edge_ = min(min(uv.x * aspect, (1. - uv.x) * aspect), min(uv.y, 1. - uv.y));
  float rime = smoothstep(.34 * grown, 0., edge_ + (fbm(p * 7.) - .5) * .3);
  float fog = .2 + .18 * fbm(p * 5. + 3.) + .26 * rime;
  vec3 sharp_ = outside(uv, .004);
  vec3 blurred = outside(uv + (vec2(noise(p * 70.), noise(p * 70. + 5.)) - .5) * .025, .05);
  vec3 white = mix(vec3(.96, .98, 1.), snow, .25);
  vec3 frosted = mix(blurred * vec3(.84, .9, .97), white, fog);
  frosted += (noise(p * 130.) - .5) * .05 * (.4 + rime);
  frosted *= 1. - .16 * shade * (1. - ice);
  // A fern throws a little shade on the glass, so it reads over snow too.
  frosted = mix(frosted, white, ice);
  vec3 c = mix(frosted, sharp_, clear_);
  // Melt water stands at the rim and in a few drops inside it.
  c += .22 * exp(-pow((open - .004) / .006, 2.));
  c *= 1. - .1 * exp(-pow((open - .018) / .008, 2.));
  vec2 cell = floor(p * 30.), at = fract(p * 30.) - .25 - .5 * hash2(cell);
  float drop = step(.7, hash(cell + 3.)) * smoothstep(.07, .02, open) * clear_ * smoothstep(.17, .1, length(at));
  c = mix(c, c * .82 + .28 * smoothstep(.0, .2, at.y - at.x), drop);
  return vec4(c, 1.);
}`;

export interface FrostFernsProps extends ComponentProps<'div'> {
  /** How wide the warm spot is, as part of the height. */
  radius?: number;
  /** Seconds until a melted spot has frozen over again. */
  refreeze?: number;
  /** How fast the ferns creep in at the start. */
  creep?: number;
}

/** Frost ferns on a window pane. The warmth of the pointer melts a round hole, and ice closes it again from the rim. */
export function FrostFerns({ radius = 0.19, refreeze = 5, creep = 1, className, children, ...props }: FrostFernsProps) {
  const box = useRef<HTMLDivElement>(null);
  const data = useMemo(() => {
    const warm = Array.from({ length: KEPT * 3 }, () => 0);
    // Somebody has just breathed a hole in it.
    warm.splice(0, 3, 0.5, 0.45, 0.9);
    return { warm };
  }, []);
  const next = useRef(1);
  const newest = useRef(0);
  const wake = useFrame(box, ({ delta, still }) => {
    if (still) return;
    let left = false;
    for (let at = 2; at < data.warm.length; at += 3) {
      data.warm[at] = Math.max(0, (data.warm[at] ?? 0) - delta / refreeze);
      left ||= (data.warm[at] ?? 0) > 0;
    }
    return left;
  });
  usePointer(box, ({ u, v, inside }) => {
    if (!inside) return;
    const slot = newest.current * 3;
    const element = box.current;
    const gone = Math.hypot((u - (data.warm[slot] ?? 0)) * (element?.offsetWidth ?? 1), (1 - v - (data.warm[slot + 1] ?? 0)) * (element?.offsetHeight ?? 1));
    // A finger that stays keeps one spot warm. One that moves leaves a trail.
    if (gone > radius * (element?.offsetHeight ?? 300) * 0.45 || (data.warm[slot + 2] ?? 0) === 0) {
      newest.current = next.current;
      next.current = (next.current + 1) % KEPT;
      data.warm.splice(newest.current * 3, 3, u, 1 - v, 1);
    } else data.warm.splice(slot, 3, u, 1 - v, 1);
    wake();
  });

  return (
    <>
      <Style name="frost-ferns">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-frost-ferns', className)}>
        <Shader
          fragment={fragment}
          uniforms={{
            warm: data.warm,
            radius,
            creep,
            high: 'light-dark(#8db4d6,#0f1d38)',
            low: 'light-dark(#f3dccb,#3d4f74)',
            snow: 'light-dark(#f7fafc,#8fa3c4)',
            pine: 'light-dark(#2f4a52,#0c1a26)',
            glow: 'light-dark(#ffb347,#ffc163)',
          }}
          still={9}
          sharpness={1.5}
        />
        {children}
      </div>
    </>
  );
}
