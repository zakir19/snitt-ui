'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { toRgb } from '../kit/color.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-strip-curtain{position:relative;isolation:isolate;display:grid;width:100%;height:100%;overflow:clip;background:var(--sp-card);touch-action:pan-y}
.sp-strip-curtain canvas{position:absolute;inset:0;z-index:1;pointer-events:none}
`;

/** One strip. The hem lags behind the rail: where the bottom is, and where the belly at the pointer is. */
interface Strip {
  x: number;
  hem: number;
  hemSpeed: number;
  push: number;
  pushSpeed: number;
  /** Height of the belly, from 0 at the rail to 1 at the hem. */
  at: number;
}

const RAIL = 16;

interface Curtain {
  strips: Strip[];
  wide: number;
  greeted: boolean;
}

export interface StripCurtainProps extends ComponentProps<'div'> {
  /** Width of one strip, in pixels. */
  strip?: number;
}

/** Clear plastic door strips hang in front of the content. Push through, and they swing, knock their neighbours and settle. */
export function StripCurtain({ strip = 40, className, children, ...props }: StripCurtainProps) {
  const box = useRef<HTMLDivElement>(null);

  const build = ({ width }: { width: number; height: number }): Curtain => {
    const count = Math.ceil(width / strip);
    const wide = width / count;
    return { strips: Array.from({ length: count }, (_, index) => ({ x: index * wide, hem: 0, hemSpeed: 0, push: 0, pushSpeed: 0, at: 0.6 })), wide, greeted: false };
  };

  const draw = ({ context, width, height, colors, pointer, state, delta, still }: Painting<Curtain>): boolean => {
    const { strips, wide } = state;
    // Plastic glares far less over a dark room than the same white would suggest.
    const gloss = toRgb(colors.paper)[0] < 0.5 ? 0.45 : 1;
    const long = height - RAIL - 8;
    if (!state.greeted && !still) {
      state.greeted = true;
      // Somebody has just walked through.
      const middle = strips.length / 2;
      strips.forEach((one, index) => (one.hem = Math.sign(index + 0.5 - middle) * Math.max(0, 1 - Math.abs(index + 0.5 - middle) / 3) * wide * 1.3));
    }
    let moving = false;
    strips.forEach((one, index) => {
      const away = one.x + wide / 2 - pointer.x;
      // The pointer is a body in the doorway: strips are shoved to whichever side they hang on.
      const near = pointer.inside && !still ? Math.max(0, 1 - Math.abs(away) / (wide * 2.2)) : 0;
      const shove = Math.sign(away || 1) * near * wide * 1.35;
      if (near) one.at += (Math.min(0.95, Math.max(0.3, (pointer.y - RAIL) / long)) - one.at) * Math.min(1, delta * 14);
      let touch = 0;
      for (const other of [strips[index - 1], strips[index + 1]]) {
        if (other) touch += other.hem - one.hem + (other.push - one.push) * 0.6;
      }
      one.hemSpeed += ((shove * 0.55 - one.hem) * 26 + touch * 16 - one.hemSpeed * 1.5) * delta;
      one.pushSpeed += ((shove - one.push) * (near ? 260 : 70) - one.pushSpeed * (near ? 22 : 7)) * delta;
      one.hem += one.hemSpeed * delta;
      one.push += one.pushSpeed * delta;
      moving ||= Math.abs(one.hemSpeed) + Math.abs(one.hem) + Math.abs(one.push) > 0.4;
    });

    strips.forEach((one, index) => {
      /** The sideways shift of this strip at a share of its length. */
      const bend = (t: number): number => one.hem * t * t + one.push * Math.exp(-(((t - one.at) / 0.26) ** 2)) * Math.min(1, t * 4);
      const shape = (offset: number): void => {
        for (let step = 0; step <= 18; step++) {
          const t = step / 18;
          context.lineTo(one.x + offset + bend(t), RAIL + t * long - Math.abs(bend(t)) * 0.16 * t);
        }
      };
      const outline = (): void => {
        context.beginPath();
        shape(-4);
        for (let step = 18; step >= 0; step--) {
          const t = step / 18;
          context.lineTo(one.x + wide + 4 + bend(t), RAIL + t * long - Math.abs(bend(t)) * 0.16 * t);
        }
        context.closePath();
      };
      outline();
      context.fillStyle = colors.tone;
      context.globalAlpha = 0.07 + (index % 2) * 0.025;
      context.fill();
      context.strokeStyle = colors.edge;
      context.globalAlpha = 0.55;
      context.lineWidth = 1;
      context.stroke();
      // The shine that says it is plastic.
      context.strokeStyle = '#fff';
      context.lineCap = 'round';
      for (const [offset, thick, alpha] of [
        [6, 3, 0.3],
        [11, 1, 0.26],
        [wide * 0.72, 7, 0.1],
      ] as const) {
        context.beginPath();
        shape(offset);
        context.lineWidth = thick;
        context.globalAlpha = alpha * gloss;
        context.stroke();
      }
      context.globalAlpha = 1;
    });

    context.fillStyle = colors.soft;
    context.fillRect(0, 0, width, RAIL);
    context.fillStyle = colors.edge;
    context.fillRect(0, RAIL - 2, width, 2);
    for (const one of strips) {
      context.fillStyle = colors.quiet;
      context.beginPath();
      context.arc(one.x + wide / 2, RAIL / 2 - 1, 3, 0, Math.PI * 2);
      context.fill();
    }
    return moving;
  };

  return (
    <>
      <Style name="strip-curtain">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-strip-curtain', className)}>
        {children}
        <Canvas key={strip} draw={draw} setup={build} pointerOver={box} still={1} />
      </div>
    </>
  );
}
