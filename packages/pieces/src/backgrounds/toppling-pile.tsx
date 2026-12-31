'use client';

import { useRef, type ComponentProps } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { toRgb } from '../kit/color.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-toppling-pile{position:relative;isolation:isolate;width:100%;height:100%;overflow:clip;background:var(--sp-paper)}
.sp-toppling-pile canvas{position:absolute;inset:0;z-index:-1}
`;

interface Pile {
  columns: number;
  rows: number;
  grains: Int32Array;
  /** Negative where no sand has been yet, then 1 when it arrives, fading to 0. */
  fresh: Float32Array;
  sheet: HTMLCanvasElement;
  image: ImageData;
  /** Where the sand falls: one spout, or a row of them across a wide frame. */
  spouts: number[];
  /** Grains each spout has let go. */
  poured: number;
  /** Seconds since this lace was begun. */
  age: number;
}

/** Pushes every cell that holds four or more one grain to each side. Sand that reaches the rim falls off. */
function sweep({ columns, rows, grains }: Pile): boolean {
  let moved = false;
  for (let y = 1; y < rows - 1; y++) {
    for (let at = y * columns + 1, end = at + columns - 2; at < end; at++) {
      const fours = grains[at]! >> 2;
      if (!fours) continue;
      moved = true;
      grains[at]! &= 3;
      grains[at - 1]! += fours;
      grains[at + 1]! += fours;
      grains[at - columns]! += fours;
      grains[at + columns]! += fours;
    }
  }
  return moved;
}

/** How much of the way to the corners the lace has come when it first shows. */
const START = 0.45;
/** Seconds the finished lace stays, and seconds it takes to fade. */
const ADMIRE = 5;
const FADE = 1;

/** Grains a spout needs for its lace to reach the corners of its share of the frame. */
function wanted({ columns, rows, spouts }: Pile, share: number): number {
  return Math.round(8 * share ** 2 * ((columns / spouts.length / 2) ** 2 + (rows / 2) ** 2));
}

function pour(pile: Pile, total: number, rounds: number): void {
  for (const spout of pile.spouts) pile.grains[spout]! += total - pile.poured;
  pile.poured = total;
  for (let round = 0; round < rounds && sweep(pile); round++);
}

/** A table with a little sand already on it. */
function begin(pile: Pile): void {
  pile.grains.fill(0);
  pile.poured = 0;
  pile.age = 0;
  pour(pile, wanted(pile, START), 20000);
  pile.grains.forEach((held, at) => (pile.fresh[at] = held ? 0 : -1));
}

export interface TopplingPileProps extends ComponentProps<'div'> {
  /** Side of one cell, in pixels. */
  grain?: number;
  /** Seconds the lace takes to grow out to the corners. */
  grow?: number;
}

/** Grains fall on one spot. A cell that holds four topples onto its neighbours, and a lace of perfect symmetry grows. */
export function TopplingPile({ grain = 4, grow = 14, className, children, ...props }: TopplingPileProps) {
  const box = useRef<HTMLDivElement>(null);

  const build = ({ width, height }: { width: number; height: number }): Pile => {
    // Odd both ways, so there is a true middle. The outermost cells are off the edge of the frame.
    const columns = (Math.ceil(width / grain) + 2) | 1;
    const rows = (Math.ceil(height / grain) + 2) | 1;
    const sheet = document.createElement('canvas');
    sheet.width = columns;
    sheet.height = rows;
    const count = Math.max(1, Math.round(width / height));
    const spouts = Array.from({ length: count }, (_, index) => (rows >> 1) * columns + Math.floor(((index + 0.5) * columns) / count));
    const pile: Pile = { columns, rows, grains: new Int32Array(columns * rows), fresh: new Float32Array(columns * rows), sheet, image: new ImageData(columns, rows), spouts, poured: 0, age: 0 };
    begin(pile);
    return pile;
  };

  const draw = ({ context, width, height, colors, state: pile, delta, still }: Painting<Pile>): void => {
    const { columns, rows, grains, fresh, image, sheet } = pile;
    pile.age += delta;
    if (still) pour(pile, wanted(pile, 1), 20000);
    else if (pile.age > grow + ADMIRE + FADE) begin(pile);
    else if (pile.age <= grow) pour(pile, Math.max(pile.poured, wanted(pile, START + (1 - START) * (pile.age / grow))), Math.ceil(400000 / grains.length));

    // One hue from the page to the full tone, so whatever stands in front stays easy to read.
    const paper = toRgb(colors.card);
    const tone = toRgb(colors.tone);
    const spark = toRgb(colors.series[1]!);
    const shades = [0.04, 0.16, 0.34, 0.6].map((share) => paper.map((part, channel) => part + (tone[channel]! - part) * share));
    const left = still ? 1 : Math.min(1, (grow + ADMIRE + FADE - pile.age) / FADE);
    for (let at = 0; at < grains.length; at++) {
      const held = grains[at]!;
      if (held && fresh[at]! < 0) fresh[at] = still ? 0 : 1;
      // New ground glows for a moment: that edge is the avalanche.
      const heat = held > 3 ? 1 : Math.max(0, fresh[at]!);
      if (fresh[at]! > 0) fresh[at] = Math.max(0, fresh[at]! - delta * 1.5);
      const shade = fresh[at]! < 0 ? paper : shades[Math.min(3, held)]!;
      const pixel = at * 4;
      for (let channel = 0; channel < 3; channel++) {
        const flat = shade[channel]! + (spark[channel]! - shade[channel]!) * heat;
        image.data[pixel + channel] = (paper[channel]! + (flat - paper[channel]!) * left) * 255;
      }
      image.data[pixel + 3] = 255;
    }
    sheet.getContext('2d')?.putImageData(image, 0, 0);
    context.imageSmoothingEnabled = false;
    context.drawImage(sheet, Math.round((width - columns * grain) / 2), Math.round((height - rows * grain) / 2), columns * grain, rows * grain);
  };

  return (
    <>
      <Style name="toppling-pile">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-toppling-pile', className)}>
        <Canvas key={`${grain} ${grow}`} draw={draw} setup={build} still={3} />
        {children}
      </div>
    </>
  );
}
