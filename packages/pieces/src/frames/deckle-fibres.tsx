'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { createRandom, noise } from '../kit/random.ts';
import { Style, classes } from '../kit/style.tsx';

/** Room around the sheet for hairs to stand in. */
const ROOM = 34;

const css = `
.sp-deckle-fibres{position:relative;isolation:isolate;display:grid;place-items:center;width:min(100%,380px);min-height:260px;padding:${ROOM + 26}px ${ROOM + 10}px}
.sp-deckle-fibres canvas{position:absolute;inset:0;z-index:-1;touch-action:pan-y}
.sp-deckle-fibres-body{text-align:center}
@media (forced-colors:active){.sp-deckle-fibres{border:1px solid}}
`;

interface Hair {
  x: number;
  y: number;
  /** Straight out from the sheet, and how it lies when nobody touches it. */
  out: number;
  flat: number;
  /** How it stands up this time, 0 flat to 1 upright, and which way it is pushed. */
  up: number;
  speed: number;
  push: number;
  length: number;
  curl: number;
}

interface Sheet {
  hairs: Hair[];
  outline: [number, number][];
  flecks: [number, number, number][];
  /** Where the pointer was in the last frame. */
  last: { x: number; y: number } | null;
}

/** Walks round the sheet and tears its edge: a slow wobble with a fine one on top. */
function tear({ width, height }: { width: number; height: number }): Sheet {
  const random = createRandom(31);
  const w = width - ROOM * 2;
  const h = height - ROOM * 2;
  const sides = [
    { x: ROOM, y: ROOM, dx: w, dy: 0, out: -Math.PI / 2 },
    { x: ROOM + w, y: ROOM, dx: 0, dy: h, out: 0 },
    { x: ROOM + w, y: ROOM + h, dx: -w, dy: 0, out: Math.PI / 2 },
    { x: ROOM, y: ROOM + h, dx: 0, dy: -h, out: Math.PI },
  ];
  const outline: [number, number][] = [];
  const hairs: Hair[] = [];
  sides.forEach((side, at) => {
    const length = Math.hypot(side.dx, side.dy);
    for (let step = 0; step < length; step += 3) {
      const wobble = (noise(step * 0.045, at * 9) - 0.5) * 9 + (random() - 0.5) * 2.4;
      const x = side.x + (side.dx * step) / length + Math.cos(side.out) * wobble;
      const y = side.y + (side.dy * step) / length + Math.sin(side.out) * wobble;
      outline.push([x, y]);
      for (let hair = 0; hair < 2; hair += 1) {
        hairs.push({
          x: x - Math.cos(side.out) * 1.5,
          y: y - Math.sin(side.out) * 1.5,
          out: side.out + (random() - 0.5) * 0.8,
          flat: (random() < 0.5 ? -1 : 1) * (1.2 + random() * 0.4),
          up: 0,
          speed: 0,
          push: 0,
          length: 6 + random() ** 2 * 17,
          curl: (random() - 0.5) * 7,
        });
      }
    }
  });
  const flecks = Array.from({ length: 150 }, (): [number, number, number] => [ROOM + 6 + random() * (w - 12), ROOM + 6 + random() * (h - 12), random() * Math.PI]);
  return { hairs, outline, flecks, last: null };
}

export interface DeckleFibresProps extends ComponentProps<'div'> {
  /** How near the pointer has to come, in pixels, before a hair gets up. */
  reach?: number;
}

/** A sheet of handmade paper. The loose fibres of its torn edge stand up as the pointer brushes past, and lie down again slowly. */
export function DeckleFibres({ reach = 46, className, children, ...props }: DeckleFibresProps) {
  const box = useRef<HTMLDivElement>(null);

  const draw = ({ context, width, height, colors, pointer, state: sheet, time, delta, still }: Painting<Sheet>): boolean => {
    const { hairs, outline, flecks } = sheet;
    context.beginPath();
    outline.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    context.shadowColor = colors.dark ? '#0009' : '#1a1f3326';
    context.shadowBlur = 18;
    context.shadowOffsetY = 8;
    context.fillStyle = colors.card;
    context.fill();
    context.shadowColor = 'transparent';
    context.strokeStyle = colors.line;
    context.stroke();

    context.lineCap = 'round';
    context.strokeStyle = colors.line;
    context.lineWidth = 1;
    context.beginPath();
    for (const [x, y, angle] of flecks) {
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4);
    }
    context.stroke();

    // Once, when it first shows, a breath runs round the edge so you see that it moves.
    const breath = time < 1.6 ? (time / 1.5) * Math.PI * 2 - Math.PI * 0.75 : null;
    const moved = sheet.last ? { x: pointer.x - sheet.last.x, y: pointer.y - sheet.last.y } : { x: 0, y: 0 };
    sheet.last = pointer.inside ? { x: pointer.x, y: pointer.y } : null;

    let busy = breath !== null;
    // Fibres are not all as thick: a few stout ones give the edge its body.
    const lying = [new Path2D(), new Path2D()];
    const standing = [new Path2D(), new Path2D()];
    for (const [index, hair] of hairs.entries()) {
      const distance = pointer.inside ? Math.hypot(hair.x - pointer.x, hair.y - pointer.y) : Infinity;
      let target = distance < reach ? Math.min(1, (1 - distance / reach) * 2) : 0;
      if (target) hair.push += (Math.max(-1, Math.min(1, (moved.x * -Math.sin(hair.out) + moved.y * Math.cos(hair.out)) / 8)) - hair.push) * 0.3;
      if (breath !== null) {
        const angle = Math.atan2((hair.y - height / 2) * width, (hair.x - width / 2) * height);
        const near = Math.cos(angle - breath);
        if (near > 0.92) target = Math.max(target, (near - 0.92) * 12);
      }
      if (still) hair.up = 0.25;
      else if (target > hair.up) {
        // Gets up on a spring, with a little quiver.
        hair.speed += ((target - hair.up) * 190 - hair.speed * 14) * delta;
        hair.up += hair.speed * delta;
      } else {
        hair.speed = 0;
        hair.up += (target - hair.up) * Math.min(1, delta * (0.5 + hair.length / 60));
        if (hair.up < 0.002) hair.up = 0;
        hair.push *= 1 - delta;
      }
      if (hair.up > 0.002) busy = true;
      const angle = hair.out + hair.flat * (1 - hair.up) + hair.push * 0.7 * hair.up;
      const long = hair.length * (0.5 + hair.up * 1.1);
      const tipX = hair.x + Math.cos(angle) * long;
      const tipY = hair.y + Math.sin(angle) * long;
      const path = (hair.up > 0.2 ? standing : lying)[index % 7 === 0 ? 1 : 0]!;
      path.moveTo(hair.x, hair.y);
      path.quadraticCurveTo((hair.x + tipX) / 2 - Math.sin(angle) * hair.curl, (hair.y + tipY) / 2 + Math.cos(angle) * hair.curl, tipX, tipY);
    }
    // Pulp, not ink: even a standing fibre lets the page through.
    context.strokeStyle = colors.quiet;
    for (const thick of [0, 1]) {
      context.lineWidth = thick ? 1.7 : 0.75;
      const lift = colors.dark ? 1.7 : 1;
      context.globalAlpha = (thick ? 0.3 : 0.45) * lift;
      context.stroke(lying[thick]!);
      context.globalAlpha = Math.min(1, (thick ? 0.55 : 0.75) * lift);
      context.stroke(standing[thick]!);
    }
    return busy || pointer.inside;
  };

  return (
    <>
      <Style name="deckle-fibres">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-deckle-fibres', className)}>
        <Canvas draw={draw} setup={tear} pointerOver={box} still={3} />
        <div className="sp-deckle-fibres-body">{children}</div>
      </div>
    </>
  );
}
