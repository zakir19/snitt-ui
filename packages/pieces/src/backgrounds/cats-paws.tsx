import type { ComponentProps } from 'react';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cats-paws{position:relative;isolation:isolate;width:100%;height:100%;background:light-dark(#b8d3df,#16283a);overflow:clip}
.sp-cats-paws canvas{position:absolute;inset:0;z-index:-1}
`;

const fragment = `
uniform vec3 high, low, dark, shore, glint;
uniform float gusts;
// Where a gust has its claws on the water. p is in heights of the frame.
float paw(vec2 p, float t) {
  float most = 0.;
  float now = floor(t / gusts);
  for (int i = 0; i < 4; i++) {
    float k = now - float(i);
    float age = t - k * gusts;
    float life = age / (gusts * 2.9);
    if (life > 1.) continue;
    vec2 from = vec2(hash(vec2(k, 1.)) * aspect * .8 - .1, .1 + .8 * hash(vec2(k, 2.)));
    float way = -.45 + .5 * hash(vec2(k, 3.));
    vec2 q = vec2(dot(p - from, vec2(cos(way), sin(way))), dot(p - from, vec2(-sin(way), cos(way))));
    float front = .05 + .62 * (1. - exp(-age * .34));
    float back = front - .16 - .24 * min(1., age * .4);
    // The fan: narrow where it struck, wider the further it has run, split into toes.
    float wide = .014 + max(q.x, 0.) * .36;
    float toes = (noise(vec2(q.y / wide * 3. + k * 7., q.x * 3. - age * .5)) - .5) * 1.4;
    float rag = (noise(q * vec2(18., 34.) - vec2(age * 2.4, 0.)) - .5) * .55;
    float x = q.x - toes * .2;
    float side = smoothstep(1.25, .3, abs(q.y) / wide + rag);
    float along = smoothstep(front + .03, front - .03, x + rag * .08) * smoothstep(back - .12, back + .1, x + rag * .1);
    float fade_ = smoothstep(0., .08, life) * smoothstep(1., .45, life);
    most = max(most, side * along * fade_);
  }
  return most;
}
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = time + gusts * 3.;
  // Looking across the water: the far end is at the top, and small.
  float away = 1. / (1.55 - uv.y);
  vec2 w = vec2((uv.x - .5) * aspect * away, away) * 3.;
  float ruffle = paw(p, t);
  vec2 at = vec2(aspect * .6, .36);
  // A slow swell that bends the reflections.
  vec2 swell = vec2(noise(w * vec2(1.3, 3.2) + vec2(t * .12, -t * .2)), noise(w * vec2(2.1, 4.6) - t * .17)) - .5;
  float mirror = uv.y + swell.y * .07;
  vec3 c = mix(low, high, smoothstep(1.0, .05, mirror));
  c = mix(c, glint, smoothstep(.52, .85, noise(vec2(p.x * 1.7 + swell.x * .9, mirror * 6. + swell.y))) * .45);
  // The wooded shore, standing on its head in the glass.
  float wood = .93 - .06 * noise(vec2((p.x + swell.x * .12) * 4., 2.)) - .035 * noise(vec2((p.x + swell.x * .1) * 19., 5.));
  c = mix(c, shore, smoothstep(wood - .006, wood + .006, mirror + swell.x * .02));
  // Ruffled water: many little facets, each showing either dark deep or bright sky.
  vec2 fine = w * vec2(12., 38.) + vec2(-t * 7., t * 2.);
  float facet = noise(fine + noise(fine * .5) * 1.6) + .5 * noise(fine * 2.1 - t * 3.) - .75;
  vec3 rough = mix(dark, high, smoothstep(.02, .5, facet) * .8);
  rough = mix(rough, dark * .7, smoothstep(.0, -.45, facet));
  // At the rim, and as it dies, a paw breaks up into single ripples instead of turning grey.
  float cover = smoothstep(.16, .5, ruffle + facet * .7 * smoothstep(0., .3, ruffle));
  c = mix(c, rough, cover * .9);
  c += glint * cover * step(.6, facet) * .7;
  // The dinghy and its reflection. It leans when a paw gets to it.
  float heel = paw(at, t) * .7 + .025 * sin(t * 1.4);
  for (int pass = 0; pass < 2; pass++) {
    // Drawn a quarter larger than its measurements.
    vec2 q = (p - at) / 1.25;
    float soft_ = .0032;
    float keep = 1.;
    if (pass == 0) {
      q.y = -q.y * 1.1 - .012;
      q += swell * vec2(.035, .02) * (.4 + min(1., -(p.y - at.y) * 6.));
      float broken = paw(p, t);
      q.x += (noise(vec2(p.y * 90., p.x * 6. + t * 3.)) - .5) * (.012 + broken * .09);
      keep = .55 * (1. - broken * .8) * step(p.y, at.y);
    }
    q = turn(-heel) * q;
    float main_ = max(max(-q.x - .001, q.y - .235 + q.x * 2.35), .03 - q.y);
    float jib = max(max(q.x + .008, .034 - q.y), q.y - .185 - q.x * 2.1);
    float mast = max(abs(q.x + .004) - .0028, max(-q.y, q.y - .245));
    float hull = max(max(q.y - .022, -q.y - .002), abs(q.x) - .075 - q.y * 1.4);
    c = mix(c, vec3(.97, .96, .92), smoothstep(soft_, -soft_, main_) * keep);
    c = mix(c, vec3(.9, .36, .24), smoothstep(soft_, -soft_, jib) * keep);
    c = mix(c, vec3(.14, .17, .2), smoothstep(soft_, -soft_, min(mast, hull)) * keep);
  }
  return vec4(c, 1.);
}`;

export interface CatsPawsProps extends ComponentProps<'div'> {
  /** Seconds between one gust and the next. */
  every?: number;
  /** How fast time goes. */
  speed?: number;
}

/** Flat water touched by gusts: dark ruffled fans race across and die, and a dinghy leans when one reaches it. */
export function CatsPaws({ every = 2.2, speed = 1, className, children, ...props }: CatsPawsProps) {
  return (
    <>
      <Style name="cats-paws">{css}</Style>
      <div {...props} className={classes('sp sp-cats-paws', className)}>
        <Shader
          fragment={fragment}
          uniforms={{
            gusts: every,
            high: 'light-dark(#9cc3d8,#2b4a68)',
            low: 'light-dark(#e6eef0,#5a6f8c)',
            dark: 'light-dark(#2d5f7c,#0a1826)',
            shore: 'light-dark(#3c5c58,#0d1b22)',
            glint: 'light-dark(#fffdf6,#c9d8ee)',
          }}
          speed={speed}
          still={3.4}
        />
        {children}
      </div>
    </>
  );
}
