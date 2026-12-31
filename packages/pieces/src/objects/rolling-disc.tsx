'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-rolling-disc{position:relative;display:block;width:min(100%,420px);height:280px;border-radius:16px;background:var(--sp-card);overflow:clip;text-align:start}
.sp-rolling-disc-say{position:absolute;inset-inline-start:18px;bottom:14px;font-weight:600;font-size:15px}
.sp-rolling-disc-rate{position:absolute;inset-inline-end:18px;top:14px;font-size:14px;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
@media (forced-colors:active){.sp-rolling-disc{border:1px solid}}
`;

export interface RollingDiscProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What the button says. */
  children?: string;
  /** Seconds until it lies still. */
  lasts?: number;
}

/** How steeply it is seen from above: 0 is from the side, 1 straight down. */
const VIEW = 0.52;
const SIDE = Math.sqrt(1 - VIEW ** 2);

interface Spin {
  /** Seconds since the flick. Below zero nobody has flicked it. */
  age: number;
  /** Where on its rim it touches the table, and how far its face has turned. */
  touch: number;
  face: number;
}

/** A heavy disc on its edge. As it sinks flatter its wobble races faster and faster, and then, all at once, it is over. */
export function RollingDisc({ children = 'Spin the disc', lasts = 7, className, onClick, ...props }: RollingDiscProps) {
  const spin = useRef<Spin>({ age: -1, touch: 0.6, face: 0 });
  const wake = useRef<() => void>(null);
  const rate = useRef<HTMLSpanElement>(null);

  const draw = ({ context, width, height, colors, palette, delta, still }: Painting<undefined>): boolean => {
    const now = spin.current;
    const isGoing = now.age >= 0 && now.age < lasts && !still;
    if (isGoing) now.age += delta;
    const left = Math.max(0, 1 - now.age / lasts);
    // Energy leaves it evenly, so the lean goes with the third root of the time left, and the wobble with one over its square root.
    const lean = now.age < 0 ? 0.34 : 1.02 * Math.cbrt(left) * Math.min(1, 0.55 + now.age * 1.5);
    const wobble = left > 0 && now.age >= 0 ? Math.min(150, 5.2 / Math.sqrt(Math.max(0.0008, Math.sin(lean)))) : 0;
    if (isGoing) {
      now.touch += wobble * delta;
      now.face += wobble * (1 - Math.cos(lean)) * delta;
    }
    if (rate.current) rate.current.textContent = now.age < 0 ? '' : wobble ? `${(wobble / (2 * Math.PI)).toFixed(1)} wobbles a second` : 'Still';

    const size = Math.min(width * 0.3, height * 0.42);
    const [middle, floor] = [width / 2, height * 0.56];
    // The rim: a circle leaning by `lean`, its lowest point at `touch`, seen from above at an angle.
    const spot = (angle: number, radius: number, lift = 0): [number, number] => {
      const [along, across] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
      const high = (size - along) * Math.sin(lean) + lift * Math.cos(lean);
      const flat = along * Math.cos(lean) + lift * Math.sin(lean);
      const [x, z] = [flat * Math.cos(now.touch) - across * Math.sin(now.touch), flat * Math.sin(now.touch) + across * Math.cos(now.touch)];
      return [middle + x, floor + z * VIEW - high * SIDE];
    };
    const ringOf = (radius: number, lift: number): void => {
      context.beginPath();
      for (let step = 0; step <= 72; step++) context.lineTo(...spot((step / 72) * Math.PI * 2, radius, lift));
      context.closePath();
    };
    const thick = size * 0.09;

    // The shadow is the same disc without its height.
    context.fillStyle = palette.shade!;
    context.beginPath();
    for (let step = 0; step <= 60; step++) {
      const angle = (step / 60) * Math.PI * 2;
      const [along, across] = [Math.cos(angle) * size * Math.cos(lean), Math.sin(angle) * size];
      const high = (size - Math.cos(angle) * size) * Math.sin(lean);
      context.lineTo(middle + along * Math.cos(now.touch) - across * Math.sin(now.touch) + high * 0.42, floor + 5 + (along * Math.sin(now.touch) + across * Math.cos(now.touch)) * VIEW + high * 0.1);
    }
    context.fill();

    ringOf(size, 0);
    context.fillStyle = palette.under!;
    context.fill();
    // Its edge, as a stack of rims.
    for (let step = 1; step <= 6; step++) {
      ringOf(size, (thick * step) / 6);
      context.fillStyle = step === 6 ? palette.top! : palette.edge!;
      context.fill();
    }
    context.strokeStyle = palette.shine!;
    context.lineWidth = 1.5;
    context.stroke();
    ringOf(size * 0.78, thick);
    context.strokeStyle = palette.edge!;
    context.stroke();
    // A mark on its face. It creeps round slowly while the rim races, which is the odd thing about it.
    context.beginPath();
    context.moveTo(...spot(now.face - 0.09, size * 0.72, thick));
    context.lineTo(...spot(now.face, size * 0.3, thick));
    context.lineTo(...spot(now.face + 0.09, size * 0.72, thick));
    context.fillStyle = colors.tone;
    context.fill();
    return isGoing;
  };

  return (
    <>
      <Style name="rolling-disc">{css}</Style>
      <button
        type="button"
        {...props}
        className={classes('sp sp-rolling-disc', className)}
        onClick={(event) => {
          onClick?.(event);
          Object.assign(spin.current, { age: 0 });
          wake.current?.();
        }}
      >
        <Canvas
          draw={draw}
          wakeRef={wake}
          palette={{ top: 'light-dark(#d5d9e1,#aab0bc)', edge: 'light-dark(#8d94a3,#6c7381)', under: 'light-dark(#6d7484,#4c525e)', shine: 'light-dark(#ffffff,#dfe3ea)', shade: 'light-dark(rgb(20 24 40/.2),rgb(0 0 0/.5))' }}
        />
        <span className="sp-rolling-disc-say">{children}</span>
        <span ref={rate} className="sp-rolling-disc-rate" aria-hidden="true" />
      </button>
    </>
  );
}
