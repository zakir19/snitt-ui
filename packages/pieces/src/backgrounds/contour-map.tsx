'use client';

import { useRef, type ComponentProps } from 'react';
import { Shader } from '../kit/shader.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-contour-map{position:relative;isolation:isolate;width:100%;height:100%;background:var(--sp-card);overflow:clip}
.sp-contour-map canvas{position:absolute;inset:0;z-index:-1}
`;

const fragment = `
uniform float height, lines;
float hills(vec2 p) { return noise(p) * .56 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 3.) * .1; }
vec4 paint(vec2 uv) {
  vec2 p = vec2(uv.x * aspect, uv.y) * 2.1;
  float land = hills(p + vec2(time * .016, time * .009)) + .35 * hills(p * .5 - time * .012);
  vec2 away = vec2((uv.x - pointer.x) * aspect, uv.y - pointer.y);
  land += hover * height * exp(-dot(away, away) * 14.);
  float level = land * lines;
  // On flat land the lines would run together, so a line is never wider than this.
  float width = max(fwidth(level), .018);
  float thin = 1. - smoothstep(.6, 1.5, abs(fract(level - .5) - .5) / width);
  float thick = 1. - smoothstep(1.1, 2.1, abs(fract(level / 5. - .5) - .5) / (width / 5.));
  vec3 c = mix(card, soft, smoothstep(.45, 1.1, land) * .8);
  c = mix(c, ink, thin * .2);
  c = mix(c, tone, thick * .85);
  return vec4(c, 1.);
}`;

export interface ContourMapProps extends ComponentProps<'div'> {
  /** How high the hill under the pointer gets. */
  hill?: number;
  /** How many height lines there are between valley and top. */
  lines?: number;
  /** How fast the land drifts. 0 leaves only the hill. */
  speed?: number;
}

/** A map whose height lines drift slowly. A hill rises under the pointer and the lines close around it. */
export function ContourMap({ hill = 0.5, lines = 22, speed = 1, className, children, ...props }: ContourMapProps) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <>
      <Style name="contour-map">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-contour-map', className)}>
        <Shader fragment={fragment} uniforms={{ height: hill, lines }} speed={speed} still={30} pointerOver={box} />
        {children}
      </div>
    </>
  );
}
