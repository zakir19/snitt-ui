'use client';

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { createRandom } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-tape-burnish{display:grid;justify-items:center;gap:20px;width:min(100%,380px)}
.sp-tape-burnish-note{position:relative;width:100%;padding:30px 22px 26px;border-radius:4px;background:var(--sp-card);box-shadow:0 10px 24px -16px #0007;font-size:18px;line-height:1.6;text-align:center}
.sp-tape-burnish-tape{position:absolute;inset-inline:-6px;top:50%;height:78px;margin-top:-39px;rotate:-2.5deg}
.sp-tape-burnish-tape canvas{display:block;touch-action:none;cursor:grab}
.sp-tape-burnish-tape canvas:active{cursor:grabbing}
.sp-tape-burnish button{min-height:44px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;transition:scale var(--sp-press)}
.sp-tape-burnish button:active{scale:.97}
@media (prefers-reduced-motion:reduce){.sp-tape-burnish button{transition:none}}
@media (forced-colors:active){.sp-tape-burnish-tape{display:none}.sp-tape-burnish button{border:1px solid}}
`;

interface Bubble {
  x: number;
  y: number;
  radius: number;
  /** Speed while it is being chased. */
  dx: number;
  dy: number;
  /** 1 while it is trapped, down to 0 as it escapes over the edge. */
  left: number;
}

interface Roll {
  /** Where the tape has been pressed down: opaque there. */
  mask: HTMLCanvasElement;
  bubbles: Bubble[];
  last: { x: number; y: number } | null;
  /** Seconds into a stroke made by the button. */
  auto: number;
  run: number;
}

const BRUSH = 19;
const EDGE = 7;

function lay(size: { width: number; height: number }): Roll {
  const random = createRandom(12);
  const mask = Object.assign(document.createElement('canvas'), { width: Math.ceil(size.width), height: Math.ceil(size.height) });
  const bubbles = [0.14, 0.33, 0.47, 0.66, 0.84].map((u) => ({ x: u * size.width, y: size.height * (0.24 + random() * 0.52), radius: 6 + random() * 4.5, dx: 0, dy: 0, left: 1 }));
  return { mask, bubbles, last: null, auto: -1, run: 0 };
}

/** Presses the tape down along one bit of a stroke, and shoves the bubbles in its way. */
function press(roll: Roll, from: { x: number; y: number }, to: { x: number; y: number }, brush: number): void {
  const context = roll.mask.getContext('2d');
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (!context || !length) return;
  for (let step = 0; step <= length; step += 5) {
    const x = from.x + ((to.x - from.x) * step) / length;
    const y = from.y + ((to.y - from.y) * step) / length;
    const spot = context.createRadialGradient(x, y, brush * 0.45, x, y, brush);
    spot.addColorStop(0, '#000c');
    spot.addColorStop(1, '#0000');
    context.fillStyle = spot;
    context.fillRect(x - brush, y - brush, brush * 2, brush * 2);
    for (const bubble of roll.bubbles) {
      const away = Math.hypot(bubble.x - x, bubble.y - y);
      const gap = brush * 0.8 + bubble.radius;
      if (away >= gap || bubble.left < 1) continue;
      // It runs ahead of the finger, a little to the side it was already on.
      bubble.dx = ((bubble.x - x) / (away || 1)) * 60 + ((to.x - from.x) / length) * 40;
      bubble.dy = ((bubble.y - y) / (away || 1)) * 60 + ((to.y - from.y) / length) * 40;
      bubble.x = x + ((bubble.x - x) / (away || 1)) * gap;
      bubble.y = y + ((bubble.y - y) / (away || 1)) * gap;
    }
  }
}

export interface TapeBurnishProps extends ComponentProps<'div'> {
  /** The note under the tape. */
  children: ReactNode;
  /** Text on the button that rubs the tape down for you. */
  action?: string;
}

/** A strip of tape lies milky over a note and turns clear where you rub it down. Trapped bubbles run ahead of your finger until you chase them out. */
export function TapeBurnish({ children, action = 'Rub it down', className, ...props }: TapeBurnishProps) {
  const [fresh, setFresh] = useState(0);
  const [rubbed, setRubbed] = useState(false);
  const asked = useRef(false);
  const wake = useRef<(() => void) | null>(null);

  const draw = ({ context, width, height, colors, palette, pointer, state: roll, delta, still }: Painting<Roll>): boolean => {
    if (asked.current) {
      asked.current = false;
      roll.auto = 0;
      if (still) press(roll, { x: 0, y: height / 2 }, { x: width, y: height / 2 }, height);
    }
    if (roll.auto >= 0) {
      // Three passes, high, low and middle, like a thumb going to and fro.
      const spot = (t: number): { x: number; y: number } => {
        const pass = Math.min(2, Math.floor(t));
        const way = (1 - Math.cos((t - pass) * Math.PI)) / 2;
        return { x: -10 + (width + 20) * (pass === 1 ? 1 - way : way), y: height * [0.3, 0.7, 0.5][pass]! };
      };
      const next = Math.min(2.999, roll.auto + delta * 1.5);
      press(roll, spot(roll.auto), spot(next), BRUSH * 1.25);
      roll.auto = still || next >= 2.999 ? -1 : next;
    }
    if (pointer.down) {
      if (roll.last) press(roll, roll.last, pointer, BRUSH);
      roll.last = { x: pointer.x, y: pointer.y };
    } else roll.last = null;

    // The strip, with ends torn off the roll.
    const strip = new Path2D();
    strip.moveTo(0, EDGE);
    strip.lineTo(width, EDGE);
    for (let y = EDGE, odd = 1; y < height - EDGE; y += 4, odd = 1 - odd) strip.lineTo(width - odd * 5, y);
    strip.lineTo(width, height - EDGE);
    strip.lineTo(0, height - EDGE);
    for (let y = height - EDGE, odd = 1; y > EDGE; y -= 4, odd = 1 - odd) strip.lineTo(odd * 5, y);
    strip.closePath();
    context.fillStyle = palette.milk!;
    context.fill(strip);
    // The frosting: without grain a veil only looks like a paler paper.
    context.fillStyle = palette.frost!;
    const random = createRandom(5);
    for (let index = 0; index < width * 2.4; index += 1) context.fillRect(random() * width, EDGE + random() * (height - EDGE * 2), 1.5, 1.5);
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(roll.mask, 0, 0, width, height);
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = palette.gloss!;
    context.fill(strip);
    context.strokeStyle = palette.rim!;
    context.lineWidth = 1;
    context.stroke(strip);

    let moving = false;
    for (const bubble of roll.bubbles) {
      if (bubble.left <= 0) continue;
      bubble.x += bubble.dx * delta;
      bubble.y += bubble.dy * delta;
      bubble.dx *= 1 - Math.min(1, delta * 7);
      bubble.dy *= 1 - Math.min(1, delta * 7);
      const out = bubble.y < EDGE + 3 || bubble.y > height - EDGE - 3 || bubble.x < 6 || bubble.x > width - 6;
      if (out || bubble.left < 1) bubble.left -= delta * 4;
      moving ||= bubble.left < 1 || Math.abs(bubble.dx) + Math.abs(bubble.dy) > 2;
      // It swells as it breaks out at the edge, and it is never quite round.
      const radius = bubble.radius * (1 + (1 - bubble.left) * 0.9);
      const squash = 0.82 + ((bubble.radius * 7) % 1) * 0.16;
      context.save();
      context.translate(bubble.x, bubble.y);
      context.rotate(bubble.radius);
      context.scale(1, squash);
      context.globalAlpha = Math.max(0, bubble.left);
      // Air under tape: clear in the middle, a soft dark rim, one glint.
      const air = context.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.2, 0, 0, radius);
      air.addColorStop(0, palette.air!);
      air.addColorStop(0.7, palette.air!);
      air.addColorStop(1, palette.rim!);
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.fillStyle = air;
      context.fill();
      context.restore();
      context.globalAlpha = Math.max(0, bubble.left);
      context.beginPath();
      context.arc(bubble.x, bubble.y, radius * 0.62, Math.PI * 1.08, Math.PI * 1.45);
      context.strokeStyle = colors.dark ? '#fffc' : '#fff';
      context.lineWidth = 2;
      context.lineCap = 'round';
      context.stroke();
    }
    context.globalAlpha = 1;
    if (roll.bubbles.every((bubble) => bubble.left <= 0) && !roll.run) {
      roll.run = 1;
      setRubbed(true);
    }
    return pointer.down || moving || roll.auto >= 0;
  };

  return (
    <>
      <Style name="tape-burnish">{css}</Style>
      <div {...props} className={classes('sp sp-tape-burnish', className)}>
        <div className="sp-tape-burnish-note">
          {children}
          <div className="sp-tape-burnish-tape">
            <Canvas
              key={fresh}
              draw={draw}
              setup={lay}
              wakeRef={wake}
              still={1}
              palette={{ milk: 'light-dark(rgb(228 220 186 / .44), rgb(214 214 224 / .4))', frost: 'light-dark(rgb(255 255 255 / .75), rgb(255 255 255 / .22))', gloss: 'light-dark(rgb(180 160 90 / .07), rgb(255 255 255 / .05))', rim: 'light-dark(rgb(90 80 40 / .28), rgb(255 255 255 / .28))', air: 'light-dark(rgb(255 255 255 / .6), rgb(255 255 255 / .1))' }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (rubbed) {
              setRubbed(false);
              setFresh(fresh + 1);
            } else {
              asked.current = true;
              setRubbed(true);
              wake.current?.();
            }
          }}
        >
          {rubbed ? 'Lay fresh tape' : action}
        </button>
      </div>
    </>
  );
}
