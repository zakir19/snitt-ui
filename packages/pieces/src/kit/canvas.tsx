'use client';

import { useEffect, useEffectEvent, useRef, type ComponentProps, type RefObject } from 'react';
import { readColors, resolveColor, watchTheme, type Colors } from './color.ts';
import { useFrame, type Frame } from './live.ts';
import { NOWHERE, usePointer, type Pointer } from './pointer.ts';

export interface Painting<State> extends Frame {
  /** Already scaled: draw in CSS pixels. */
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  colors: Colors;
  /** The colours of the `palette` prop, ready to paint with. */
  palette: Record<string, string>;
  pointer: Pointer;
  /** What `setup` returned. */
  state: State;
}

export interface CanvasProps<State> extends Omit<ComponentProps<'canvas'>, 'children' | 'ref'> {
  /** Draws one frame. Return `false` when nothing moves any more. */
  draw: (painting: Painting<State>) => boolean | void;
  /** Makes what the drawing remembers, such as particles. Runs again when the size changes. */
  setup?: (size: { width: number; height: number }) => State;
  /**
   * Materials of its own, by name, written as CSS colours: `light-dark(…)`,
   * `color-mix(…)` and variables all work. They follow the theme.
   */
  palette?: Record<string, string>;
  /** Which second to show when nothing may move. */
  still?: number;
  /** Set to false to stop. */
  active?: boolean;
  /** Keeps what was drawn before, for trails. */
  keep?: boolean;
  /** Gets a function that wakes a drawing at rest, for a key or a button. */
  wakeRef?: RefObject<(() => void) | null>;
  /** Follow the pointer over this element instead of the canvas, when something lies on top. */
  pointerOver?: RefObject<Element | null>;
}

/** Sharper than this costs a lot and nobody sees it. */
const MOST_PIXELS = 2;

/**
 * A 2D canvas that fills its parent, stays sharp, knows the colours of the
 * theme and only draws while it can be seen. It is decoration, so it is hidden
 * from screen readers.
 */
export function Canvas<State = undefined>({ draw, setup, palette, still, active = true, keep = false, wakeRef, pointerOver, style, ...props }: CanvasProps<State>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const memory = useRef<{ context: CanvasRenderingContext2D | null; width: number; height: number; colors: Colors | null; palette: Record<string, string>; state: State } | null>(null);
  const pointer = usePointer(pointerOver ?? canvas, () => wake());

  const paint = (frame: Frame): boolean | void => {
    const { context, width, height, colors, palette: paints, state } = memory.current ?? {};
    if (!context || !colors || !paints || !width || !height) return;
    if (!keep || frame.still) context.clearRect(0, 0, width, height);
    context.save();
    const result = draw({ ...frame, context, width, height, colors, palette: paints, pointer: pointer.current ?? NOWHERE, state: state as State });
    context.restore();
    return result;
  };
  const wake = useFrame(canvas, paint, { still, active });
  useEffect(() => {
    if (wakeRef) wakeRef.current = wake;
  }, [wake, wakeRef]);

  const mix = (element: HTMLElement): Record<string, string> => Object.fromEntries(Object.entries(palette ?? {}).map(([name, color]) => [name, resolveColor(element, color)]));

  const measure = useEffectEvent((width: number, height: number) => {
    const element = canvas.current;
    if (!element || !width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, MOST_PIXELS);
    element.width = Math.round(width * density);
    element.height = Math.round(height * density);
    const context = element.getContext('2d');
    context?.scale(density, density);
    memory.current = { context, width, height, colors: memory.current?.colors ?? readColors(element), palette: memory.current?.palette ?? mix(element), state: setup?.({ width, height }) as State };
    wake(true);
  });
  const repaint = useEffectEvent(() => {
    if (!canvas.current || !memory.current) return;
    memory.current.colors = readColors(canvas.current);
    memory.current.palette = mix(canvas.current);
    wake(true);
  });
  const paints = JSON.stringify(palette);
  useEffect(() => repaint(), [paints]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measure(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    const unwatch = watchTheme(() => repaint());
    return () => {
      observer.disconnect();
      unwatch();
    };
  }, [wake]);

  return <canvas ref={canvas} aria-hidden="true" {...props} style={{ width: '100%', height: '100%', ...style }} />;
}
