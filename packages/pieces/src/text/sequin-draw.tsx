'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { hash } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-sequin-draw{position:relative;display:block;width:100%;height:1.85em;border-radius:14px;background:var(--sp-card);line-height:1.85;text-align:center;touch-action:pan-y;overflow:clip;min-width:0}
.sp-sequin-draw button:focus-visible{outline-offset:-5px}
.sp-sequin-draw canvas{position:absolute;inset:0}
.sp-sequin-draw button{position:absolute;inset:0;width:100%;border-radius:inherit;cursor:crosshair}
.sp-sequin-draw-word{display:block;white-space:nowrap}
.sp-sequin-draw[data-ready] .sp-sequin-draw-word{opacity:0}
@media (forced-colors:active){.sp-sequin-draw[data-ready] .sp-sequin-draw-word{opacity:1}.sp-sequin-draw canvas{display:none}}
`;

interface Sequin {
  x: number;
  y: number;
  /** Half turns: even shows the dark face, odd the coloured one. */
  turned: number;
  angle: number;
  speed: number;
  /** Seconds before it starts to turn. */
  wait: number;
  /** One of the few that catch the light when they lie flat. */
  shines: boolean;
}

interface Cloth {
  sequins: Sequin[];
  radius: number;
  last: { x: number; y: number } | null;
  waves: number;
  /** Every way a disc can look, drawn once. A word has thousands of them. */
  discs?: { key: string; sheet: HTMLCanvasElement; cell: number };
}

const EDGE = 0.14;
/** Steps between seen from the side and seen flat. */
const STEPS = 18;

/** Four rows of discs: dark, dark with a glint, coloured, coloured with a glint. From left to right they turn to face you. */
function cutDiscs(radius: number, scale: number, colors: Painting<Cloth>['colors']): { sheet: HTMLCanvasElement; cell: number } {
  const sheet = document.createElement('canvas');
  const cell = Math.ceil((radius + 1.5) * 2 * scale);
  sheet.width = cell * STEPS;
  sheet.height = cell * 4;
  const pen = sheet.getContext('2d');
  if (!pen) return { sheet, cell };
  for (let row = 0; row < 4; row++) {
    for (let step = 0; step < STEPS; step++) {
      const thin = EDGE + (1 - EDGE) * (step / (STEPS - 1));
      pen.setTransform(scale, 0, 0, scale, (step + 0.5) * cell, (row + 0.5) * cell);
      pen.fillStyle = row < 2 ? colors.ink : colors.tone;
      pen.beginPath();
      pen.ellipse(0, 0, radius, radius * thin, 0, 0, Math.PI * 2);
      pen.fill();
      // A rim in the colour of the ground, so each disc lies on its neighbour instead of melting into it.
      pen.strokeStyle = colors.card;
      pen.lineWidth = 0.8;
      pen.stroke();
      // The hole it is sewn through.
      pen.fillStyle = colors.card;
      pen.globalAlpha = 0.55;
      pen.beginPath();
      pen.ellipse(0, 0, radius * 0.16, radius * 0.16 * thin, 0, 0, Math.PI * 2);
      pen.fill();
      // Light catches the upper edge: of a few that lie flat, and of every one while it turns.
      if (thin < 0.7 || row % 2) {
        pen.strokeStyle = colors.paper;
        pen.lineWidth = 1.2;
        pen.globalAlpha = thin < 0.7 ? 1 - thin : 0.75;
        pen.beginPath();
        pen.ellipse(0, 0, radius * 0.62, radius * 0.62 * thin, 0, Math.PI * 1.1, Math.PI * 1.65);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    }
  }
  return { sheet, cell };
}

export interface SequinDrawProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The word. Short and heavy reads best. */
  children: string;
  /** Distance between two sequins, in pixels. */
  grain?: number;
}

/** A word sewn in two-sided sequins. Stroke it one way and they flip to colour, stroke back and they lie dark again. */
export function SequinDraw({ children, grain = 7, className, ...props }: SequinDrawProps) {
  const box = useRef<HTMLSpanElement>(null);
  /** How often the whole word has been asked to flip from the keyboard. */
  const asked = useRef(0);

  const sew = (word: string) => ({ width, height }: { width: number; height: number }): Cloth => {
    const sequins: Sequin[] = [];
    const sheet = document.createElement('canvas');
    sheet.width = Math.ceil(width);
    sheet.height = Math.ceil(height);
    const pen = sheet.getContext('2d', { willReadFrequently: true });
    if (pen && box.current) {
      const family = getComputedStyle(box.current).fontFamily;
      // A little air between the letters, or the discs close the gaps.
      pen.letterSpacing = '8px';
      pen.font = `900 100px ${family}`;
      const size = Math.min(height * 0.82, (width * 0.9 * 100) / pen.measureText(word).width);
      pen.font = `900 ${size}px ${family}`;
      pen.textAlign = 'center';
      const ink = pen.measureText(word);
      pen.fillText(word, width / 2, (height + ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
      const pixels = pen.getImageData(0, 0, sheet.width, sheet.height).data;
      const rise = grain * 0.87;
      for (let row = 0; row * rise < height; row += 1) {
        for (let x = (row % 2) * (grain / 2); x < width; x += grain) {
          const y = row * rise;
          if ((pixels[(Math.round(y) * sheet.width + Math.round(x)) * 4 + 3] ?? 0) < 150) continue;
          // A first ripple across the word shows that these are discs that turn.
          sequins.push({ x, y, turned: 2, angle: 0, speed: 0, wait: 0.2 + (x + y) / 620, shines: hash(x, y) > 0.82 });
        }
      }
      box.current.dataset.ready = '';
    }
    return { sequins, radius: grain * 0.6, last: null, waves: asked.current };
  };

  const draw = ({ context, colors, pointer, state, delta, still }: Painting<Cloth>): boolean => {
    const { sequins, radius } = state;
    const from = state.last;
    state.last = pointer.inside ? { x: pointer.x, y: pointer.y } : null;
    if (from && pointer.inside) {
      const dx = pointer.x - from.x;
      const dy = pointer.y - from.y;
      const length = dx * dx + dy * dy;
      if (length > 1) {
        const colour = dx + dy * 0.35 > 0 ? 1 : 0;
        for (const sequin of sequins) {
          const along = Math.min(1, Math.max(0, ((sequin.x - from.x) * dx + (sequin.y - from.y) * dy) / length));
          if (Math.hypot(sequin.x - from.x - dx * along, sequin.y - from.y - dy * along) > 17) continue;
          if (sequin.turned % 2 !== colour) {
            sequin.turned += 1;
            sequin.wait = hash(sequin.x, sequin.y) * 0.06;
          }
        }
      }
    }
    if (state.waves !== asked.current) {
      state.waves = asked.current;
      for (const sequin of sequins) {
        if (sequin.turned % 2 !== asked.current % 2) sequin.turned += 1;
        sequin.wait = sequin.x / 500;
      }
    }

    const scale = context.getTransform().a || 1;
    const key = [colors.ink, colors.tone, colors.card, colors.paper, scale].join();
    if (state.discs?.key !== key) state.discs = { key, ...cutDiscs(radius, scale, colors) };
    const { sheet, cell } = state.discs;
    const size = cell / scale;

    let moving = false;
    for (const sequin of sequins) {
      const target = sequin.turned * Math.PI;
      if (still) sequin.angle = target;
      else if (sequin.wait > 0) {
        sequin.wait -= delta;
        moving = true;
      } else if (Math.abs(target - sequin.angle) > 0.01 || Math.abs(sequin.speed) > 0.05) {
        sequin.speed += ((target - sequin.angle) * 210 - sequin.speed * 19) * delta;
        sequin.angle += sequin.speed * delta;
        moving = true;
      } else sequin.angle = target;

      const face = Math.cos(sequin.angle);
      const step = Math.max(0, Math.round(((Math.abs(face) - EDGE) / (1 - EDGE)) * (STEPS - 1)));
      const row = (face > 0 ? 0 : 2) + (sequin.shines ? 1 : 0);
      context.drawImage(sheet, step * cell, row * cell, cell, cell, sequin.x - size / 2, sequin.y - size / 2, size, size);
    }
    return moving;
  };

  return (
    <>
      <Style name="sequin-draw">{css}</Style>
      <span {...props} ref={box} className={classes('sp sp-sequin-draw', className)}>
        <span className="sp-sequin-draw-word">{children}</span>
        <Canvas key={`${children} ${grain}`} draw={draw} setup={sew(children)} pointerOver={box} still={1} />
        <button
          type="button"
          aria-label={`Flip the sequins of ${children}`}
          onClick={() => {
            asked.current += 1;
            // The loop may be resting. A pointer event is what wakes the canvas.
            box.current?.dispatchEvent(new PointerEvent('pointerleave'));
          }}
        />
      </span>
    </>
  );
}
