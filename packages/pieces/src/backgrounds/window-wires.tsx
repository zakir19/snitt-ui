'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { resolveColor } from '../kit/color.ts';
import { hash, noise } from '../kit/random.ts';
import { createSpring } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-window-wires{position:relative;isolation:isolate;width:100%}
.sp-window-wires-view{position:sticky;top:0;height:var(--view);margin-bottom:calc(var(--view) * -1);z-index:-1;overflow:clip}
.sp-window-wires-view canvas{position:absolute;inset:0}
`;

const PAINT = {
  high: 'light-dark(#b9d3e6,#0b1220)',
  low: 'light-dark(#eef1ea,#24344a)',
  far: 'light-dark(#a9bfb6,#182536)',
  near: 'light-dark(#7d9a7c,#101b22)',
  field: 'light-dark(#c9bd83,#1b221c)',
  wire: 'light-dark(#24303a,#b8c6d6)',
  wood: 'light-dark(#3a2e27,#05080c)',
  glass: 'light-dark(#4f8f8b,#8fd0c8)',
  house: 'light-dark(#a9402f,#5c241d)',
  lamp: 'light-dark(#f4ecd8,#ffd27a)',
};

/** Ground covered for one pixel of scrolling. */
const PACE = 2.4;
/** From one pole to the next. */
const SPAN = 250;

interface Ride {
  way: ReturnType<typeof createSpring>;
  from?: string;
  paint?: typeof PAINT;
}

export interface WindowWiresProps extends ComponentProps<'div'> {
  /** Height of the window onto the line, in pixels. */
  view?: number;
  /** How far the wires sag between two poles, in pixels. */
  sag?: number;
}

/** Scrolling is a train ride. The wires swoop down and each passing pole flicks them up again, faster the faster you go. */
export function WindowWires({ view = 360, sag = 46, className, style, children, ...props }: WindowWiresProps) {
  const root = useRef<HTMLDivElement>(null);
  const travel = useRef(0);
  const wake = useRef<() => void>(null);

  useEffect(() => {
    const read = (): void => {
      if (!root.current) return;
      // Only the change matters to a train, so this holds in any box that scrolls, however deep.
      travel.current = -root.current.getBoundingClientRect().top;
      wake.current?.();
    };
    read();
    document.addEventListener('scroll', read, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', read, { capture: true });
  }, []);

  const draw = ({ context, width, height, state, delta, still, colors }: Painting<Ride>): boolean => {
    if (state.from !== colors.paper && root.current) {
      state.from = colors.paper;
      state.paint = Object.fromEntries(Object.entries(PAINT).map(([name, value]) => [name, resolveColor(root.current!, value)])) as typeof PAINT;
    }
    const paint = state.paint ?? PAINT;
    state.way.target = travel.current * PACE;
    // For less motion the train waits at the platform.
    const way = still ? 90 : state.way.step({ delta, still });
    const fast = still ? 0 : Math.min(1, Math.abs(state.way.speed) / 1400);

    const sky = context.createLinearGradient(0, 0, 0, height * 0.75);
    sky.addColorStop(0, paint.high);
    sky.addColorStop(1, paint.low);
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    /** A ridge that slides past at its own share of the train's speed. */
    const ridge = (base: number, rise: number, share: number, size: number, fill: string): void => {
      context.fillStyle = fill;
      context.beginPath();
      context.moveTo(0, height);
      for (let x = 0; x <= width + 8; x += 8) context.lineTo(x, base - rise * noise((x + way * share) / size, share * 40));
      context.lineTo(width, height);
      context.fill();
    };
    ridge(height * 0.74, height * 0.22, 0.04, 90, paint.far);
    ridge(height * 0.82, height * 0.14, 0.14, 70, paint.near);
    // Red cottages out in the field, here and there.
    for (let index = Math.floor((way * 0.3) / 330); index * 330 - way * 0.3 < width; index++) {
      const x = index * 330 - way * 0.3 + hash(index) * 180;
      const y = height * 0.8;
      context.fillStyle = paint.house;
      context.fillRect(x, y - 15, 30, 15);
      context.fillStyle = paint.wood;
      context.beginPath();
      context.moveTo(x - 4, y - 14);
      context.lineTo(x + 15, y - 27);
      context.lineTo(x + 34, y - 14);
      context.fill();
      context.fillStyle = paint.lamp;
      context.fillRect(x + 6, y - 11, 6, 6);
      context.fillRect(x + 19, y - 11, 6, 6);
    }
    ridge(height * 0.86, height * 0.04, 0.45, 60, paint.field);

    const offset = ((way % SPAN) + SPAN) % SPAN;
    const wires = [0.17, 0.24, 0.33, 0.4];
    context.strokeStyle = paint.wire;
    wires.forEach((share, row) => {
      context.lineWidth = row < 2 ? 1.6 : 1.2;
      context.beginPath();
      for (let x = 0; x <= width + 4; x += 4) {
        const along = (((x + offset) % SPAN) + SPAN) % SPAN / SPAN;
        context.lineTo(x, share * height + sag * (1 - row * 0.08) * 4 * along * (1 - along));
      }
      context.stroke();
    });
    for (let x = -offset; x < width + SPAN; x += SPAN) {
      // At speed a pole is a smear.
      const smear = fast * 34;
      context.fillStyle = paint.wood;
      for (let ghost = smear > 3 ? 4 : 0; ghost >= 0; ghost--) {
        context.globalAlpha = ghost ? 0.18 : 1 - fast * 0.25;
        const at = x + Math.sign(state.way.speed) * (ghost * smear) / 4;
        context.fillRect(at - 5, height * 0.12, 10, height);
        context.fillRect(at - 22, height * 0.17 - 3, 44, 5);
        context.fillRect(at - 18, height * 0.33 - 3, 36, 5);
      }
      context.globalAlpha = 1;
      context.fillStyle = paint.glass;
      wires.forEach((share) => {
        context.beginPath();
        context.roundRect(x - 3, share * height - 6, 6, 8, 2);
        context.fill();
      });
    }
    return !state.way.resting;
  };

  return (
    <>
      <Style name="window-wires">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-window-wires', className)} style={{ ...vars({ '--view': `${view}px` }), ...style }}>
        <div className="sp-window-wires-view">
          <Canvas draw={draw} setup={() => ({ way: createSpring(travel.current * PACE, { bounce: 0, duration: 520 }, 0.2) })} wakeRef={wake} still={1} />
        </div>
        {children}
      </div>
    </>
  );
}
