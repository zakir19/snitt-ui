'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-bark-galleries{position:relative;isolation:isolate;width:100%;height:100%;background:var(--sp-card);overflow:clip}
.sp-bark-galleries canvas{position:absolute;inset:0;z-index:-1}
`;

/** Seconds from the first bite to the last exit hole. */
const DONE = 3.6;

const fragment = `
uniform float tracks, seed;
uniform vec3 wood, grain, dug, rim, grub, bark;
const float TOP = .9, FOOT_ = .1;

// Height of track i on one side, d away from the mother gallery.
float course(float i, float side, float d, float space) {
  float home = TOP - .025 - (i + .25 + .5 * step(0., side)) * space;
  float grown = smoothstep(0., .3, d);
  float fan = (home - .5) * (1. + 1.25 * d * d / (d + .16));
  float key = i * 7.3 + side * 3. + seed;
  // The wander stays under half the gap to the neighbour, so two tracks can never meet.
  float wander = (noise(vec2(d * 26., key)) - .5) * .6 + sin(d * (70. + 30. * hash(vec2(key, 6.))) + key) * .17;
  return .5 + fan + wander * space * (1. + 1.6 * d) * grown * .8;
}

vec4 paint(vec2 uv) {
  vec2 p = vec2((uv.x - .5) * aspect, uv.y);
  float side = p.x < 0. ? -1. : 1.;
  float d = abs(p.x), px = 1. / resolution.y;
  float space = (TOP - FOOT_ - .05) / tracks;

  // Pale sapwood with long fibres and a few pale flecks.
  float fibre = noise(vec2(p.x * 70. + noise(p * 4.) * 6., p.y * 4.));
  vec3 c = mix(wood, grain, smoothstep(.35, .8, fibre) * .55 + (fbm(p * vec2(9., 2.5)) - .5) * .7);
  c += (hash(floor(gl_FragCoord.xy / 1.5)) - .5) * .035;

  float cut = 1e3, frass = 0., head = 1e3, mouth = 1e3, hole = 1e3, lit = 0.;
  float nearest = floor((TOP - .025 - (.5 + (p.y - .5) / (1. + 1.25 * d * d / (d + .16)))) / space - .25 - .5 * step(0., side) + .5);
  for (int k = -2; k <= 2; k++) {
    float i = nearest + float(k);
    if (i < 0. || i >= tracks) continue;
    float key = i * 7.3 + side * 3. + seed;
    float reach = (aspect * .5 - .05) * (.55 + .42 * hash(vec2(key, 1.)));
    // Eggs are laid as she climbs down, so the upper young are older and further.
    float born = .25 + (i / tracks) * 1.1 + .12 * hash(vec2(key, 2.));
    float age = clamp((time - born) / 1.9, 0., 1.);
    float far = reach * (1. - pow(1. - age, 1.6));
    if (age <= 0.) continue;
    float y = course(i, side, d, space);
    float slope = (course(i, side, d + .006, space) - y) / .006;
    float wide = mix(.0028, space * .32, pow(clamp(d / reach, 0., 1.), .8));
    float across = (p.y - y) / sqrt(1. + slope * slope);
    float at = min(d, far);
    float to = length(vec2(across, max(d - at, 0.) * 1.1)) - wide * (d > far ? mix(.008, space * .32, pow(far / reach, .8)) / wide : 1.);
    if (to < cut) { cut = to; lit = across; frass = noise(vec2(d * 150., across * 260. + key)); }
    vec2 tip = vec2(far, course(i, side, far, space));
    float size = mix(.004, space * .22, pow(far / reach, .8));
    if (age < 1.) {
      vec2 body = (vec2(d, p.y) - tip) * vec2(.62, 1.);
      head = min(head, length(body) - size);
      mouth = min(mouth, length(body - vec2(size * .65, 0.)) - size * .48);
    }
    else {
      // The chamber where it turns into a beetle, and the hole it leaves by.
      vec2 room = (vec2(d, p.y) - tip - vec2(.008, 0.)) * vec2(.62, 1.);
      cut = min(cut, length(room) - size * 1.15);
      float left = smoothstep(born + 2., born + 2.15, time);
      hole = min(hole, length(vec2(d, p.y) - tip - vec2(.012, 0.)) - size * .62 * left - (1. - left));
    }
  }

  // The mother gallery: straight down, bored first.
  float bored = TOP - (TOP - FOOT_) * smoothstep(0., 1.3, time);
  float spine = length(vec2(p.x + .0016 * sin(p.y * 40.), p.y - clamp(p.y, bored, TOP))) - .0125;
  if (spine < cut) { cut = spine; lit = -p.x; frass = noise(p * vec2(300., 90.)) * .7; }
  float room = length((p - vec2(0., TOP)) * vec2(.8, 1.)) - .022;
  cut = min(cut, room);

  // A groove: dark floor with packed dust, a shadow under the upper wall and light on the lower.
  float inside = smoothstep(px, -px, cut);
  c = mix(c, c * .72, smoothstep(.014, 0., cut) * .5);
  vec3 groove = dug * (.86 + .34 * smoothstep(.35, .75, frass));
  groove *= 1. - .28 * smoothstep(-.001, .007, lit);
  c = mix(c, groove, inside);
  c = mix(c, rim, smoothstep(px * 2.2, 0., abs(cut - px)) * step(lit, 0.) * .8);
  c = mix(c, grub, smoothstep(px, -px, head));
  c = mix(c, dug * .6, smoothstep(px * 2., 0., abs(head)) * .8);
  c = mix(c, rim * vec3(.75, .5, .35), smoothstep(px, -px, mouth));
  c = mix(c, rim, smoothstep(px * 2.5, 0., abs(hole - px * 2.)));
  c = mix(c, dug * .35, smoothstep(px, -px, hole));
  float beetle = length((p - vec2(0., bored - .004)) * vec2(1.7, 1.)) - .02 * step(time, 1.3) + step(1.3, time);
  c = mix(c, dug * .25, smoothstep(px, -px, beetle));

  // Bark still clinging to the sides.
  float torn = aspect * .5 - .028 - .05 * fbm(vec2(p.y * 9., side * 4.));
  float shade = smoothstep(torn - .025, torn, d);
  c *= 1. - .3 * shade * step(d, torn);
  vec3 skin = bark * (.55 + .8 * noise(vec2(p.x * 80., p.y * 14. + noise(p * 20.) * 2.)));
  c = mix(c, skin, smoothstep(torn - px, torn + px, d));
  return vec4(c, 1.);
}`;

export interface BarkGalleriesProps extends ComponentProps<'div'> {
  /** How many young eat their way out on each side. */
  tracks?: number;
  /** Another number, another tree. */
  seed?: number;
  /** How fast they eat. */
  speed?: number;
}

/**
 * A bark beetle bores one straight gallery. Its young then eat outward from it
 * in winding tracks that widen as they grow and never cross.
 */
export function BarkGalleries({ tracks = 11, seed = 4, speed = 1, className, children, ...props }: BarkGalleriesProps) {
  const box = useRef<HTMLDivElement>(null);
  const eaten = useRef(0);
  const [done, setDone] = useState(false);
  // Once everyone has left, the picture stands still and costs nothing.
  useFrame(
    box,
    ({ delta }) => {
      eaten.current += delta * speed;
      if (eaten.current > DONE + 0.3) setDone(true);
    },
    { active: !done },
  );
  return (
    <>
      <Style name="bark-galleries">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-bark-galleries', className)}>
        <Shader
          fragment={fragment}
          uniforms={{
            tracks,
            seed,
            wood: 'light-dark(#e9d3a6,#5a4630)',
            grain: 'light-dark(#c9a46a,#3f301f)',
            dug: 'light-dark(#6e4522,#1b1109)',
            rim: 'light-dark(#fff4d6,#a5825a)',
            grub: 'light-dark(#fdf6e2,#e8dcc0)',
            bark: 'light-dark(#5b4636,#2b211b)',
          }}
          speed={done ? 0 : speed}
          still={30}
        />
        {children}
      </div>
    </>
  );
}
