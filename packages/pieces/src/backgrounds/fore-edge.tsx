'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useReducedMotion } from '../kit/live.ts';
import { Shader } from '../kit/shader.tsx';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-fore-edge{position:relative;width:100%;min-height:var(--sp-fore-edge-view);background:var(--sp-paper)}
.sp-fore-edge-stage{position:sticky;top:0;isolation:isolate;height:var(--sp-fore-edge-view);overflow:clip}
.sp-fore-edge-stage canvas{position:absolute;inset:0;z-index:-1}
.sp-fore-edge-words{position:absolute;inset-inline:16px;top:28px;text-align:center}
@media (prefers-reduced-motion:reduce){.sp-fore-edge{height:var(--sp-fore-edge-view)!important}}
`;

const fragment = `
uniform float open;
uniform vec3 leather, gold, cream;
const float PAGES = 38.;

vec3 scene(vec2 q) {
  float u = q.x, v = q.y;
  // Below the water line the picture is looked up upside down, with a shiver.
  float water = step(v, .27);
  if (water > 0.) { v = .54 - v + .012 * sin(v * 190. + u * 9.); u += .006 * sin(v * 130.); }
  vec3 c = mix(vec3(.98, .80, .60), vec3(.42, .62, .78), smoothstep(.3, 1., v));
  c = mix(c, vec3(1., .93, .72), smoothstep(.092, .084, length((vec2(u, v) - vec2(.74, .79)) * vec2(2.4, 1.))));
  c = mix(c, vec3(1.), smoothstep(.55, .8, fbm(vec2(u * 5., v * 17.))) * smoothstep(.55, .9, v) * .5);
  float far = .5 + .38 * pow(noise(vec2(u * 4.6 + 1.3, 2.)), 1.4) + .05 * noise(vec2(u * 17., 5.));
  float snow = far - .09 - .07 * noise(vec2(u * 34., 8.));
  c = mix(c, mix(vec3(.44, .52, .69), vec3(.97, .96, .95), step(snow, v)), smoothstep(far + .006, far, v));
  float mid = .41 + .2 * noise(vec2(u * 5.5 + 9., 3.)) + .015 * noise(vec2(u * 40., 1.));
  c = mix(c, vec3(.27, .41, .46), smoothstep(mid + .006, mid, v));
  float cell = floor(u * 34.), in_ = abs(fract(u * 34.) - .5) * 2.;
  float tree = .34 + .12 * hash(vec2(cell, 4.)) - .1 * in_ - .014 * step(.5, fract(v * 22.)) * in_;
  c = mix(c, mix(vec3(.11, .25, .2), vec3(.17, .34, .26), hash(vec2(cell, 9.))), smoothstep(tree + .006, tree, v));
  c = mix(c, vec3(.6, .55, .35), smoothstep(.302, .296, v));
  // A red cabin with a lit window on the shore.
  vec2 h = vec2((u - .3) * 1.0, v - .3);
  c = mix(c, vec3(.72, .2, .14), step(abs(h.x), .045) * step(0., h.y) * step(h.y, .09));
  c = mix(c, vec3(.2, .13, .12), step(.09, h.y) * step(h.y, .155 - abs(h.x) * 1.15));
  c = mix(c, vec3(1., .82, .38), step(abs(h.x + .012), .01) * step(.028, h.y) * step(h.y, .062));
  if (water > 0.) {
    c = mix(c, vec3(.16, .36, .48), .42);
    c += .2 * step(.93, noise(vec2(q.x * 26., q.y * 110.)) + .12) * smoothstep(.27, .1, q.y);
  }
  // A canoe with someone in it, on the water and not in its mirror.
  vec2 b = q - vec2(.66, .13);
  c = mix(c, vec3(.75, .22, .12), step(abs(b.x), .07) * step(b.y, .012) * step(-.022 + b.x * b.x * 4., b.y));
  c = mix(c, vec3(.12, .14, .18), step(length(b * vec2(3., 1.) - vec2(0., .048)), .02) + step(abs(b.x), .008) * step(.01, b.y) * step(b.y, .045));
  return c * (.94 + .1 * fbm(q * vec2(60., 26.)));
}

vec4 paint(vec2 uv) {
  vec2 p = vec2((uv.x - .5) * aspect, uv.y - .5);
  float s = smoothstep(0., 1., open);
  float half_ = min(.43 * aspect, .72);
  float high = mix(.17, .5, s);
  float x = p.x / half_;
  // Fanned pages lean over and sag towards both ends.
  float sag = s * .028 * x * x;
  float y = p.y + sag + .02;
  float lean = s * y * .09;
  float inX = half_ - abs(p.x - lean);
  float v = y / high + .5;
  float board = .034;

  vec3 table = paper;
  float under = y + high * .5 + board;
  table *= 1. - .22 * smoothstep(.12, 0., -under) * smoothstep(-.03, .1, half_ + .02 - abs(p.x)) * smoothstep(.012, -.012, under);
  vec3 c = table;

  // The two boards of the cover, a little larger than the pages.
  float wide = half_ + .022;
  float cover = step(abs(p.x - lean), wide) * (step(high * .5, abs(y)) * step(abs(y), high * .5 + board));
  vec3 hide = leather * (.82 + .25 * fbm(p * 60.)) * (1. + .3 * smoothstep(.01, 0., abs(abs(y) - high * .5 - board * .8)));
  float tooled = step(abs(abs(y) - high * .5 - board * .45), .0028);
  c = mix(c, mix(hide, gold, tooled * .9), cover);

  if (inX > 0. && abs(v - .5) < .5) {
    float line = fract(v * PAGES);
    float px = PAGES / (high * resolution.y);
    // Each page shows a sliver of its margin, and more of it the further the book is fanned.
    float shown = smoothstep(.02, .9, s) * .9;
    float margin = smoothstep(shown + px * .5, shown - px * .5, line);
    // The picture slides into place as the pages straighten.
    vec2 q = vec2((p.x - lean) / half_ * .5 + .5 + (1. - s) * ((v - .5) * .7 + .16), v);
    float sheen = pow(.5 + .5 * sin(p.x * 5.5 - s * 4. + noise(vec2(p.x * 9., floor(v * PAGES))) * 1.2), 3.);
    vec3 edgeCol = mix(gold * (.8 + .5 * sheen), cream, s * .82);
    edgeCol *= .86 + .2 * hash(vec2(floor(v * PAGES), 3.));
    edgeCol *= 1. - .34 * smoothstep(1. - px * 1.3, 1., line);
    vec3 view_ = scene(clamp(q, 0., 1.));
    // Fully fanned, the lines between pages are only a shade on the painting.
    edgeCol = mix(edgeCol, view_ * .86, smoothstep(.55, 1., s));
    vec3 page = mix(edgeCol, view_, margin * smoothstep(0., .2, s));
    page *= 1. - .3 * smoothstep(.07, 0., inX) - .25 * smoothstep(.1, 0., min(v, 1. - v)) * (1. - s * .6);
    c = mix(table, page, clamp(inX * resolution.y, 0., 1.));
  }
  return vec4(c, 1.);
}`;

export interface ForeEdgeProps extends ComponentProps<'div'> {
  /** Height of the window the book stays in while the page scrolls, in pixels. */
  view?: number;
  /** How much scrolling it takes to fan the book, in pixels. */
  travel?: number;
}

/** A closed book with gilt edges. Scrolling fans the pages, and the landscape painted on their slant slides into view. */
export function ForeEdge({ view = 360, travel = 640, className, children, style, ...props }: ForeEdgeProps) {
  const root = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(0);
  const less = useReducedMotion();

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let frame = element.parentElement;
    while (frame && !/auto|scroll/.test(getComputedStyle(frame).overflowY)) frame = frame.parentElement;
    const read = (): void => {
      const top = element.getBoundingClientRect().top - (frame?.getBoundingClientRect().top ?? 0);
      // The last tenth of the way the finished picture just stays.
      setScrolled(Math.min(1, Math.max(0, -top / (travel * 0.9))));
    };
    read();
    const target = frame ?? window;
    target.addEventListener('scroll', read, { passive: true });
    return () => target.removeEventListener('scroll', read);
  }, [travel]);

  return (
    <>
      <Style name="fore-edge">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-fore-edge', className)} style={{ ...vars({ '--sp-fore-edge-view': `${view}px` }), height: view + travel, ...style }}>
        <div className="sp-fore-edge-stage">
          <Shader
            fragment={fragment}
            uniforms={{ open: less ? 1 : scrolled, leather: 'light-dark(#233a5e,#2f4a75)', gold: 'light-dark(#c59b45,#a8833a)', cream: 'light-dark(#f4ecd8,#cfc6af)' }}
            speed={0}
          />
          {children && <div className="sp-fore-edge-words">{children}</div>}
        </div>
      </div>
    </>
  );
}
