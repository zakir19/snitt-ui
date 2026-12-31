'use client';

import { useEffect, useMemo, useRef, type ComponentProps, type RefObject } from 'react';
import { resolveColor, toRgb, watchTheme } from './color.ts';
import { useFrame, type Frame } from './live.ts';
import { NOWHERE, usePointer } from './pointer.ts';
import { createSpring } from './spring.ts';

/**
 * Runs a fragment shader. Browsers allow about sixteen WebGL contexts on a
 * page and drop the oldest after that, so all shaders share one: each draws in
 * turn and copies its picture to a canvas of its own. A page can hold as many
 * as you like.
 */

const HEAD = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float density;
uniform float time;
uniform vec2 pointer;
uniform float hover;
uniform vec3 ink, paper, card, soft, line, quiet, tone;
uniform vec3 series[8];
out vec4 result;
#define PI 3.141592653589793
#define TAU 6.283185307179586
#define aspect (resolution.x / resolution.y)
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return v; }
mat2 turn(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float edge(float d) { return clamp(.5 - d / fwidth(d), 0., 1.); }
`;

const FOOT = `
void main() {
  vec4 c = paint(gl_FragCoord.xy / resolution);
  c.rgb += (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) / 255.;
  result = vec4(clamp(c.rgb, 0., 1.) * c.a, c.a);
}`;

const CORNERS = `#version 300 es
in vec2 corner; void main() { gl_Position = vec4(corner, 0, 1); }`;

/** Colours of the theme that every shader can use by name. */
const NAMED = ['ink', 'paper', 'card', 'soft', 'line', 'quiet', 'tone'] as const;

interface Program {
  program: WebGLProgram;
  places: Map<string, WebGLUniformLocation | null>;
}

interface Studio {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  programs: Map<string, Program | null>;
}

let studio: Studio | null | undefined;

function openStudio(): Studio | null {
  if (studio !== undefined) return studio;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return (studio = null);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // Start again from nothing when the graphics card was needed elsewhere.
  canvas.addEventListener('webglcontextlost', () => (studio = undefined), { once: true });
  return (studio = { canvas, gl, programs: new Map() });
}

function compile({ gl, programs }: Studio, fragment: string): Program | null {
  const known = programs.get(fragment);
  if (known !== undefined) return known;
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, HEAD + fragment + FOOT],
  ] as const;
  for (const [type, source] of shaders) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(shader));
  }
  gl.bindAttribLocation(program, 0, 'corner');
  gl.linkProgram(program);
  const made = gl.getProgramParameter(program, gl.LINK_STATUS) ? { program, places: new Map() } : null;
  programs.set(fragment, made);
  return made;
}

export type Uniform = number | readonly number[] | string;

export interface ShaderProps extends Omit<ComponentProps<'canvas'>, 'children' | 'ref'> {
  /**
   * GLSL with a function `vec4 paint(vec2 uv)`. `uv` runs from 0 to 1. There to
   * use: time, pointer (0 to 1), hover (0 to 1), aspect, resolution, density
   * (drawn pixels per CSS pixel, for lines of a fixed width), the theme
   * (ink, paper, card, soft, line, quiet, tone, series[8]), and hash, hash2,
   * noise, fbm, turn, edge. Declare your own uniforms at the top.
   */
  fragment: string;
  /** Values for your own uniforms. Text is read as a CSS colour and arrives as a vec3. */
  uniforms?: Record<string, Uniform>;
  /** How fast its time goes. 0 only moves with the pointer. */
  speed?: number;
  /** Which second to show when nothing may move. */
  still?: number;
  /** Set to false to stop. */
  active?: boolean;
  /** Device pixels per CSS pixel, at most. Soft pictures look the same at 1. */
  sharpness?: number;
  /** Gets a function that wakes a picture at rest, for uniforms that change outside of React. */
  wakeRef?: RefObject<(() => void) | null>;
  /** Follow the pointer over this element instead of the canvas, when something lies on top. */
  pointerOver?: RefObject<Element | null>;
}

/** A shader that fills its parent. Give the parent a background for browsers without WebGL. */
export function Shader({ fragment, uniforms, speed = 1, still = 8, active = true, sharpness = 1.5, wakeRef, pointerOver, style, ...props }: ShaderProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useRef({ width: 0, height: 0, scale: 1 });
  const colors = useRef(new Map<string, [number, number, number]>());
  const springs = useMemo(() => ({ x: createSpring(0.5, 'follow'), y: createSpring(0.5, 'follow'), hover: createSpring(0, 'follow') }), []);
  const slow = useRef({ time: 0, average: 1 / 60, frames: 0 });

  const pointer = usePointer(pointerOver ?? canvas, () => wake());

  const color = (text: string): [number, number, number] => {
    const known = colors.current.get(text);
    if (known || !canvas.current) return known ?? [0, 0, 0];
    const made = toRgb(resolveColor(canvas.current, text));
    colors.current.set(text, made);
    return made;
  };

  const paint = (frame: Frame): boolean | void => {
    const element = canvas.current;
    const room = openStudio();
    const { width, height } = size.current;
    if (!element || !room || !width || !height) return room ? undefined : false;
    const made = compile(room, fragment);
    if (!made) return false;
    const { gl } = room;

    // Fewer pixels when the machine cannot keep up.
    const pace = slow.current;
    if (!frame.still) {
      pace.time += frame.delta * speed;
      pace.average += (frame.delta - pace.average) * 0.05;
      pace.frames += 1;
      if (pace.frames > 45 && pace.average > 0.026 && size.current.scale > 0.45) {
        size.current.scale *= 0.8;
        pace.frames = 0;
      }
    }
    const density = Math.min(window.devicePixelRatio || 1, sharpness) * size.current.scale;
    const across = Math.max(1, Math.round(width * density));
    const down = Math.max(1, Math.round(height * density));
    if (element.width !== across || element.height !== down) {
      element.width = across;
      element.height = down;
    }
    if (room.canvas.width < across) room.canvas.width = across;
    if (room.canvas.height < down) room.canvas.height = down;

    const { inside, u, v } = pointer.current ?? NOWHERE;
    if (inside) {
      springs.x.target = u;
      springs.y.target = 1 - v;
    }
    springs.hover.target = inside ? 1 : 0;
    const at = [springs.x.step(frame), springs.y.step(frame)];
    const hover = springs.hover.step(frame);

    gl.useProgram(made.program);
    gl.viewport(0, 0, across, down);
    const place = (name: string): WebGLUniformLocation | null => {
      if (!made.places.has(name)) made.places.set(name, gl.getUniformLocation(made.program, name));
      return made.places.get(name) ?? null;
    };
    const set = (name: string, value: Uniform): void => {
      const where = place(name);
      if (!where) return;
      const values = typeof value === 'string' ? color(value) : value;
      if (typeof values === 'number') gl.uniform1f(where, values);
      else if (values.length === 2) gl.uniform2fv(where, values);
      else if (values.length === 3) gl.uniform3fv(where, values);
      else if (values.length === 4) gl.uniform4fv(where, values);
      else gl.uniform1fv(where, values);
    };
    set('resolution', [across, down]);
    set('density', across / width);
    set('time', frame.still ? still : pace.time);
    set('pointer', at);
    set('hover', hover);
    for (const name of NAMED) set(name, `var(--sp-${name})`);
    if (place('series[0]')) gl.uniform3fv(place('series[0]'), Array.from({ length: 8 }, (_, index) => color(`var(--sp-${index + 1})`)).flat());
    for (const [name, value] of Object.entries(uniforms ?? {})) set(name, value);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const context = element.getContext('2d');
    context?.clearRect(0, 0, across, down);
    context?.drawImage(room.canvas, 0, room.canvas.height - down, across, down, 0, 0, across, down);
    if (speed === 0 && springs.x.resting && springs.y.resting && springs.hover.resting) return false;
  };
  const wake = useFrame(canvas, paint, { still, active });
  useEffect(() => {
    if (wakeRef) wakeRef.current = wake;
  }, [wake, wakeRef]);

  // A new value has to show, also while the picture stands still.
  const values = JSON.stringify(uniforms);
  useEffect(() => wake(), [wake, values, fragment, speed]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      size.current.width = entry.contentRect.width;
      size.current.height = entry.contentRect.height;
      wake(true);
    });
    observer.observe(element);
    const unwatch = watchTheme(() => {
      colors.current.clear();
      wake(true);
    });
    return () => {
      observer.disconnect();
      unwatch();
    };
  }, [wake]);

  return <canvas ref={canvas} aria-hidden="true" {...props} style={{ width: '100%', height: '100%', ...style }} />;
}
