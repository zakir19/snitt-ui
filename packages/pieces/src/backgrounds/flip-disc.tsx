'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { hash } from '../kit/random.ts';
import { createSpring, type Spring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-flip-disc{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:#0e0f12;touch-action:pan-y;user-select:none}
.sp-flip-disc canvas{position:absolute;inset:0;z-index:-1;cursor:crosshair}
.sp-flip-disc-grab{position:absolute;inset-inline-start:14%;bottom:20%;width:2px;height:2px}
.sp-flip-disc button{position:absolute;inset-inline-end:12px;bottom:12px;min-height:40px;padding:0 16px;border-radius:8px;background:#f2f0e9;color:#14151a;font-weight:600;box-shadow:0 0 0 6px #0e0f12;transition:scale var(--sp-press)}
.sp-flip-disc button:active{scale:.95}
.sp-flip-disc button:focus-visible{outline:2px solid #ffd21f;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.sp-flip-disc button{transition:none}}
`;

const PITCH = 15;

interface Disc {
  x: number;
  y: number;
  /** 0 shows the black side, 1 the yellow one. */
  turn: Spring;
  /** When it is told to show which side. */
  due: number;
  next: number;
}

interface Wall {
  discs: Disc[];
  last?: { x: number; y: number };
  swept: number;
  wrote: boolean;
}

/** Which discs spell the text: it is drawn very small, one pixel for each disc. */
function letters(text: string, columns: number, rows: number): (column: number, row: number) => boolean {
  const sheet = document.createElement('canvas');
  sheet.width = columns;
  sheet.height = rows;
  const pen = sheet.getContext('2d', { willReadFrequently: true });
  if (!pen) return () => false;
  pen.font = '800 100px system-ui, sans-serif';
  // Room between the letters, or they grow together at this size.
  pen.letterSpacing = '12px';
  const size = Math.min(rows * 0.62, ((columns - 2) / Math.max(1, pen.measureText(text).width)) * 100);
  pen.font = `800 ${size}px system-ui, sans-serif`;
  pen.letterSpacing = `${size * 0.12}px`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, columns / 2, rows * 0.45);
  const { data } = pen.getImageData(0, 0, columns, rows);
  return (column, row) => (data[(row * columns + column) * 4 + 3] ?? 0) > 115;
}

export interface FlipDiscProps extends ComponentProps<'div'> {
  /** What the wall writes by itself when it appears. A short word. */
  text?: string;
  /** Name of the button that turns every disc back. */
  sweep?: string;
}

/** A sign made of two-sided discs. Drag across it and every disc you pass clacks over, until the wall is swept clean. */
export function FlipDisc({ text = 'HEJ', sweep = 'Sweep clean', className, children, ...props }: FlipDiscProps) {
  const box = useRef<HTMLDivElement>(null);
  const wake = useRef<() => void>(null);
  const asked = useRef(0);

  const setup = ({ width, height }: { width: number; height: number }): Wall => {
    const columns = Math.floor(width / PITCH);
    const rows = Math.floor(height / PITCH);
    const written = letters(text, columns, rows);
    const left = (width - columns * PITCH) / 2 + PITCH / 2;
    const top = (height - rows * PITCH) / 2 + PITCH / 2;
    const discs = Array.from({ length: columns * rows }, (_, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      return {
        x: left + column * PITCH,
        y: top + row * PITCH,
        turn: createSpring(0, { bounce: 0.42, duration: 340 }),
        due: written(column, row) ? 0.25 + column * 0.035 + hash(column, row) * 0.08 : Infinity,
        next: 1,
      };
    });
    return { discs, swept: asked.current, wrote: false };
  };

  const draw = ({ context, pointer, state, time, delta, still }: Painting<Wall>): boolean => {
    if (state.swept !== asked.current) {
      state.swept = asked.current;
      // A bar of light runs across the board and takes everything with it.
      for (const disc of state.discs) Object.assign(disc, { due: time + disc.x * 0.0016 + hash(disc.x, disc.y) * 0.07, next: 0 });
    }
    if (pointer.down) {
      const from = state.last ?? pointer;
      const dx = pointer.x - from.x;
      const dy = pointer.y - from.y;
      const long = dx * dx + dy * dy || 1;
      for (const disc of state.discs) {
        const along = Math.max(0, Math.min(1, ((disc.x - from.x) * dx + (disc.y - from.y) * dy) / long));
        if (Math.hypot(disc.x - from.x - dx * along, disc.y - from.y - dy * along) < PITCH * 0.95) Object.assign(disc, { due: 0, next: 1 });
      }
      state.last = { x: pointer.x, y: pointer.y };
    } else state.last = undefined;

    let moving = false;
    for (const disc of state.discs) {
      if (disc.due !== Infinity && (still || time >= disc.due)) {
        disc.turn.target = disc.next;
        disc.due = Infinity;
      }
      const turn = disc.turn.step({ delta, still });
      moving ||= disc.due !== Infinity || !disc.turn.resting;
      const face = Math.cos(turn * Math.PI);
      const flat = Math.max(0.1, Math.abs(face));
      context.save();
      context.translate(disc.x, disc.y);
      // The socket stays, the disc turns on a slanted pin.
      context.fillStyle = '#050608';
      context.beginPath();
      context.arc(0, 1, PITCH * 0.47, 0, Math.PI * 2);
      context.fill();
      context.rotate(-Math.PI / 4);
      context.fillStyle = '#6c6f78';
      context.fillRect(-PITCH * 0.5, -0.7, PITCH, 1.4);
      context.scale(1, flat);
      context.fillStyle = face > 0 ? '#282a31' : '#ffd21f';
      context.beginPath();
      context.arc(0, 0, PITCH * 0.44, 0, Math.PI * 2);
      context.fill();
      // Light catches the rim while it is on edge.
      context.strokeStyle = face > 0 ? '#3a3d46' : '#fff0a0';
      context.globalAlpha = 0.6 + 0.4 * (1 - flat);
      context.lineWidth = 1;
      context.beginPath();
      context.arc(0, 0, PITCH * 0.38, Math.PI * 1.1, Math.PI * 1.9);
      context.stroke();
      context.restore();
    }
    return moving || pointer.down;
  };

  return (
    <>
      <Style name="flip-disc">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-flip-disc', className)}>
        <Canvas key={text} draw={draw} setup={setup} wakeRef={wake} pointerOver={box} still={4} />
        <span className="sp-flip-disc-grab" data-grab="" aria-hidden="true" />
        <button
          type="button"
          onClick={() => {
            asked.current += 1;
            wake.current?.();
          }}
        >
          {sweep}
        </button>
        {children}
      </div>
    </>
  );
}
