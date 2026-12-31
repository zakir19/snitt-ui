'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { hash, noise } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-reed-field{position:relative;isolation:isolate;width:100%;height:100%;background:var(--sp-paper);overflow:clip}
.sp-reed-field canvas{position:absolute;inset:0;z-index:-1}
`;

interface Reed {
  x: number;
  height: number;
  row: number;
  /** How far the top is pushed aside, and how fast it goes. */
  lean: number;
  speed: number;
}

const ROWS = 3;

const plant = ({ width, height }: { width: number; height: number }): Reed[] =>
  Array.from({ length: ROWS }, (_, row) => {
    const gap = 11 - row * 1.5;
    return Array.from({ length: Math.ceil(width / gap) + 1 }, (_, index) => ({
      x: (index + hash(index, row) - 0.5) * gap,
      height: height * (0.72 - row * 0.17) * (0.7 + 0.45 * hash(index, row + 9)),
      row,
      lean: 0,
      speed: 0,
    }));
  }).flat();

export interface ReedFieldProps extends ComponentProps<'div'> {
  /** How hard the wind blows. */
  wind?: number;
}

/** Reeds in the wind. They bend away from the pointer, and swing back when it has passed. */
export function ReedField({ wind = 1, className, children, ...props }: ReedFieldProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, height, colors, pointer, state: reeds, time, delta, still }: Painting<Reed[]>): void => {
    context.lineCap = 'round';
    const tints = [colors.line, colors.edge, colors.ink];
    for (const reed of reeds) {
      const gust = (noise(reed.x * 0.006 - time * 0.55 * wind, reed.row * 7) - 0.42) * 74 * wind;
      const away = reed.x - pointer.x;
      const near = pointer.inside ? Math.exp(-((away / 70) ** 2)) * Math.max(0, 1 - (height - pointer.y) / (reed.height * 1.35)) : 0;
      const target = gust + near * Math.sign(away || 1) * 80;
      if (still) reed.lean = target;
      else {
        reed.speed += ((target - reed.lean) * 46 - reed.speed * 5.5) * delta;
        reed.lean += reed.speed * delta;
      }
      // Bending keeps the length, so a reed that leans is lower.
      const drop = (reed.lean * reed.lean) / (reed.height * 2.4);
      const top = height - reed.height + drop;
      context.strokeStyle = tints[reed.row] ?? colors.ink;
      context.lineWidth = 1 + reed.row * 0.55;
      context.beginPath();
      context.moveTo(reed.x, height + 4);
      context.quadraticCurveTo(reed.x, height - reed.height * 0.55, reed.x + reed.lean, top);
      context.stroke();
      if ((reed.x * 7 + reed.row) % 5 < 1.6) {
        const tilt = Math.atan2(reed.lean * 1.4, reed.height * 0.55);
        context.fillStyle = reed.row === ROWS - 1 ? colors.tone : (tints[reed.row] ?? colors.ink);
        context.beginPath();
        context.ellipse(reed.x + reed.lean, top, 2.2 + reed.row * 0.5, 9 + reed.row * 2, tilt, 0, Math.PI * 2);
        context.fill();
      }
    }
  };

  return (
    <>
      <Style name="reed-field">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-reed-field', className)}>
        <Canvas draw={draw} setup={plant} pointerOver={box} still={3} />
        {children}
      </div>
    </>
  );
}
