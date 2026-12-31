import { at, cue, ease, mix, path, share, spring, SPRING, type Scene } from './kit.ts';
import { drawBlade, drawParts, times, turn, type Corners, type Matrix, type Part, type Pose } from './solid.ts';
import { caption, line } from './words.ts';

/*
 * One block that is cut into one thing after another. Before every cut the parts close up into
 * one block again, so each thing is seen to come out of the same piece.
 */
export const INK = '#0c0f18';
export const COBALT = '#1d58d8';
const PAPER = '#e4e6ec';
export const SUN = '#facc15';
const EMBER = '#e85a12';
const LINGON = '#c8143f';
const ROSE = '#f49ac1';
const SPRUCE = '#0f766e';
const HEATHER = '#8b3fd1';

const font = (weight: number, size: number): string => `${weight} ${size}px 'Snitt Grotesk'`;
type Ctx = CanvasRenderingContext2D;
const write = (ctx: Ctx, text: string, x: number, y: number, size: number, color: string, { weight = 620, align = 'center' as CanvasTextAlign, spacing = -0.02 } = {}): void => {
  ctx.font = font(weight, size);
  ctx.letterSpacing = `${size * spacing}px`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + size * 0.345);
};
const stroke = (ctx: Ctx, points: [number, number][], part: number, wide: number, color: string): void => {
  if (part <= 0) return;
  const lengths = points.slice(1).map(([x, y], index) => Math.hypot(x - points[index]![0], y - points[index]![1]));
  const whole = lengths.reduce((sum, length) => sum + length, 0);
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.setLineDash([whole * part, whole * 2]);
  ctx.strokeStyle = color;
  ctx.lineWidth = wide;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.setLineDash([]);
};
const faded = (ctx: Ctx, shown: number, draw: () => void): void => {
  if (shown <= 0) return;
  ctx.globalAlpha = Math.min(1, shown);
  draw();
  ctx.globalAlpha = 1;
};

/** When each thing is cut, and when it closes up again. */
const CUT = { button: at(5), choice: at(9), rows: at(13), days: at(16), bars: at(19) };
export const END = at(22);

const GAP = 9;
/** Corners where a part meets another one stay tight. */
const TIGHT = 9;

/** 0 while the block is whole, 1 when its parts stand apart. */
const apart = (t: number, from: number, to: number): number => spring(t - from, SPRING.loose) * (1 - share(t, to - 0.17, 0.15, ease.swing));

/** While the parts close up, the colour of the next thing runs over them. */
const run = (t: number, to: number): number => share(t, to - 0.31, 0.24, ease.sine);
const side = (from: string, to: string, far: number): string => (far > 0.5 ? to : from);

const words = {
  start: undefined as ReturnType<typeof line> | undefined,
};

/** Size of the whole block. */
const wide = (t: number): number =>
  path(t, [[0, 460], [CUT.button - 0.1, 780, SPRING.move], [CUT.choice - 0.2, 930, SPRING.move], [CUT.rows - 0.2, 760, SPRING.move], [CUT.days - 0.2, 800, SPRING.move], [CUT.bars - 0.2, 860, SPRING.move], [END - 0.24, 480, SPRING.move]]);
const tall = (t: number): number =>
  path(t, [[0, 460], [CUT.button - 0.1, 236, SPRING.move], [CUT.choice - 0.2, 226, SPRING.move], [CUT.rows - 0.2, 540, SPRING.move], [CUT.days - 0.2, 560, SPRING.move], [CUT.bars - 0.2, 520, SPRING.move], [END - 0.24, 480, SPRING.move]]);
const deep = (t: number): number => path(t, [[0, 130], [CUT.button - 0.1, 84, SPRING.move], [CUT.rows - 0.2, 62, SPRING.move], [CUT.bars - 0.2, 96, SPRING.move], [END - 0.24, 130, SPRING.move]]);
const round = (t: number): number => path(t, [[0, 104], [CUT.button - 0.1, 76, SPRING.move], [CUT.rows - 0.2, 56, SPRING.move], [END - 0.24, 104, SPRING.move]]);

/** How it hangs in the air. It swings over to another side at every cut. */
export function chainTurn(t: number): Matrix {
  const x = path(t, [[0, -14], [CUT.button - 0.05, -17, SPRING.heavy], [CUT.choice - 0.05, -24, SPRING.heavy], [CUT.rows - 0.05, -10, SPRING.heavy], [CUT.days - 0.05, -22, SPRING.heavy], [CUT.bars - 0.05, -14, SPRING.heavy], [END - 0.3, -10, SPRING.heavy]]);
  const y = path(t, [[0, -26], [CUT.button - 0.05, 20, SPRING.heavy], [CUT.choice - 0.05, -21, SPRING.heavy], [CUT.rows - 0.05, 23, SPRING.heavy], [CUT.days - 0.05, -18, SPRING.heavy], [CUT.bars - 0.05, 20, SPRING.heavy], [END - 0.3, 0, SPRING.heavy]]);
  const z = path(t, [[0, 7], [CUT.button - 0.05, -5, SPRING.heavy], [CUT.choice - 0.05, 5, SPRING.heavy], [CUT.rows - 0.05, -5, SPRING.heavy], [CUT.days - 0.05, 4, SPRING.heavy], [CUT.bars - 0.05, -3, SPRING.heavy], [END - 0.3, 0, SPRING.heavy]]);
  return times(turn(0, 0, z), turn(x + Math.sin(t * 1.7) * 1.4, y + Math.cos(t * 1.3) * 2.2));
}

const corners = (r: number, open: number, left: boolean, right: boolean, top = true, bottom = true): Corners => {
  const tight = Math.min(r, TIGHT * open);
  return [left && top ? r : tight, right && top ? r : tight, right && bottom ? r : tight, left && bottom ? r : tight];
};

/** Turned over, from one front to the other. */
const over = (part: number, axis: 'x' | 'y'): Matrix => (axis === 'x' ? turn(180 * part, 0) : turn(0, 180 * part));

function button(t: number, w: number, h: number, r: number, d: number): Part[] {
  const from = CUT.button;
  const open = apart(t, from, CUT.choice - 0.12);
  const press = path(t, [[0, 0], [from + 0.72, 1, SPRING.press], [from + 0.88, 0, SPRING.loose]]);
  const split = w * 0.735;
  const [left, right] = [split - GAP * open * 0.5, w - split - GAP * open * 0.5];
  const loose = open * 16;
  const shown = share(t, from + 0.02, 0.3, ease.out) * (1 - share(t, CUT.choice - 0.36, 0.12));
  const saved = share(t, from + 0.86, 0.22, ease.out);
  const sunk = -press * 46;
  const label = (ctx: Ctx): void => {
    faded(ctx, shown * (1 - saved), () => write(ctx, 'Save order', 0, saved * -70, 86, '#fff'));
    faded(ctx, shown * saved, () => write(ctx, 'Saved', 0, (1 - saved) * 70, 86, '#fff'));
  };
  const tick = (ctx: Ctx): void => {
    const drawn = share(t, from + 0.9, 0.3, ease.swing);
    faded(ctx, shown * (1 - share(t, from + 0.82, 0.12)), () => {
      stroke(ctx, [[-32, 0], [32, 0]], share(t, from + 0.08, 0.25), 15, INK);
      stroke(ctx, [[6, -28], [34, 0], [6, 28]], share(t, from + 0.16, 0.25), 15, INK);
    });
    faded(ctx, shown, () => stroke(ctx, [[-34, 2], [-10, 26], [36, -24]], drawn, 17, INK));
  };
  const roundOff = mix(TIGHT, Math.min(right, h) / 2, open);
  return [
    { x: -w / 2 + left / 2, y: 0, z: sunk * 0.4, w: left, h, corners: corners(r, open, true, false), deep: d, front: { color: COBALT, art: label }, side: side(SUN, COBALT, run(t, CUT.choice)) },
    {
      x: w / 2 - right / 2 + loose, y: 0, z: open * 34 + sunk, w: right, h, deep: d,
      corners: open < 0.02 ? corners(r, open, false, true) : [roundOff, Math.max(r, roundOff), Math.max(r, roundOff), roundOff],
      front: { color: COBALT }, back: { color: SUN, art: tick, paint: { color: COBALT, far: run(t, CUT.choice) } }, side: side(open > 0.5 || t > from + 0.6 ? EMBER : SUN, COBALT, run(t, CUT.choice)), own: over(spring(t - from - 0.02, { long: 0.5, bounce: 0.2 }), 'y'),
    },
  ];
}

function choice(t: number, w: number, h: number, r: number, d: number): Part[] {
  const from = CUT.choice;
  const open = apart(t, from, CUT.rows - 0.12);
  const shown = share(t, from + 0.02, 0.2, ease.out) * (1 - share(t, CUT.rows - 0.34, 0.12));
  const moved = from + 0.86;
  const part = (w - GAP * open * 2) / 3;
  return ['Day', 'Week', 'Month'].map((name, index): Part => {
    const x = (index - 1) * (part + GAP * open);
    const flipped = spring(t - from - 0.02 - index * 0.05, { long: 0.5, bounce: 0.18 });
    const chosen = open * (index === 1 ? path(t, [[from + 0.15, 0], [from + 0.3, 1, SPRING.loose], [moved, 0, SPRING.move]]) : index === 2 ? path(t, [[0, 0], [moved, 1, SPRING.loose]]) : 0);
    const art = (dark: boolean) => (ctx: Ctx) => faded(ctx, shown, () => write(ctx, name, 0, 0, 74, dark ? '#fff' : INK));
    const isInk = chosen > 0.5;
    const flipOver = index === 2 && t > moved ? spring(t - moved, { long: 0.42, bounce: 0.16 }) : index === 1 && t > moved ? spring(t - moved, { long: 0.42, bounce: 0.16 }) : 0;
    const base = corners(r, open, index === 0, index === 2);
    const loose = Math.min(part, h) / 2;
    return {
      x, y: 0, z: chosen * 58, w: part, h, deep: d,
      corners: base.map((corner) => mix(corner, loose, Math.min(1, Math.max(0, chosen)))) as Corners,
      front: flipOver ? { color: index === 2 ? INK : PAPER, art: art(index === 2), paint: { color: PAPER, far: run(t, CUT.rows) } } : { color: COBALT },
      back: { color: flipOver ? (index === 2 ? PAPER : INK) : index === 1 ? INK : PAPER, art: art(flipOver ? index !== 2 : index === 1), print: isInk ? 0.7 : 1 },
      side: side(chosen > 0.35 ? EMBER : COBALT, LINGON, run(t, CUT.rows)),
      own: over(flipped + flipOver, index % 2 && !flipOver ? 'x' : 'x'),
    };
  });
}

const PEOPLE = [
  { name: 'Maja Lindqvist', what: 'Shell jacket', tone: LINGON },
  { name: 'Aksel Berg', what: 'Trail boots', tone: SPRUCE },
  { name: 'Noor Haddad', what: 'Day pack', tone: COBALT },
  { name: 'Jonas Ek', what: 'Down vest', tone: HEATHER },
];
function rows(t: number, w: number, h: number, r: number, d: number): Part[] {
  const from = CUT.rows;
  const open = apart(t, from, CUT.days - 0.12);
  const shown = share(t, from + 0.04, 0.2, ease.out) * (1 - share(t, CUT.days - 0.32, 0.1));
  const part = (h - GAP * open * 3) / 4;
  const lift = path(t, [[0, 0], [from + 0.44, 1, SPRING.move], [from + 0.98, 0, SPRING.loose]]);
  const swap = spring(t - from - 0.62, { long: 0.4, bounce: 0.2 });
  return PEOPLE.map(({ name, what, tone }, index): Part => {
    // The third one comes loose, goes up one place and lies down again.
    const slot = index === 2 ? 2 - swap * 2 : index < 2 ? index + spring(t - from - 0.62 - (1 - index) * 0.04, { long: 0.4, bounce: 0.2 }) : index;
    const isHeld = index === 2;
    const edge = Math.min(1, Math.max(0, isHeld ? lift : 0));
    const base = corners(r, open, slot < 0.5, slot < 0.5, true, false);
    const low = corners(r, open, slot > 2.5, slot > 2.5, false, true);
    const at0: Corners = [base[0], base[1], low[2], low[3]];
    return {
      x: isHeld ? lift * 74 : 0, y: (slot - 1.5) * (part + GAP * open), z: isHeld ? lift * 90 : 0, w, h: part, deep: d,
      corners: at0.map((corner) => mix(corner, part / 2, edge)) as Corners,
      front: { color: PAPER },
      back: {
        color: isHeld && lift > 0.4 ? SUN : '#f6f6f3',
        art: (ctx) =>
          faded(ctx, shown, () => {
            const x = -w / 2 + 68;
            ctx.fillStyle = tone;
            ctx.beginPath();
            ctx.arc(x, 0, 38, 0, Math.PI * 2);
            ctx.fill();
            write(ctx, name.split(' ').map((word) => word[0]).join(''), x, 0, 30, '#fff', { weight: 700 });
            write(ctx, name, x + 62, -18, 40, INK, { align: 'left', weight: 650 });
            write(ctx, what, x + 62, 24, 30, '#5b6070', { align: 'left', weight: 480 });
            write(ctx, `NL-${1042 - index}`, w / 2 - 48, 0, 30, '#5b6070', { align: 'right', weight: 520 });
          }),
      },
      side: isHeld && lift > 0.4 ? EMBER : side(LINGON, EMBER, run(t, CUT.days)), own: over(spring(t - from - 0.01 - index * 0.045, { long: 0.46, bounce: 0.18 }), 'x'),
    };
  });
}

function days(t: number, w: number, h: number, r: number, d: number): Part[] {
  const from = CUT.days;
  const open = apart(t, from, CUT.bars - 0.12);
  const shown = share(t, from + 0.04, 0.18, ease.out) * (1 - share(t, CUT.bars - 0.32, 0.1));
  const [columns, lines] = [7, 5];
  const [pw, ph] = [(w - GAP * open * (columns - 1)) / columns, (h - GAP * open * (lines - 1)) / lines];
  return Array.from({ length: columns * lines }, (_, index): Part => {
    const [column, row] = [index % columns, Math.floor(index / columns)];
    const day = index + 1;
    const inRange = day >= 16 && day <= 20;
    const chosenAt = from + 0.55 + (day - 16) * 0.055;
    const chosen = inRange ? open * spring(t - chosenAt, SPRING.loose) : 0;
    const wave = from + (column + row) * 0.026;
    const isEnd = day === 16 || day === 20;
    const pressed = Math.min(1, Math.max(0, chosen));
    const base = corners(r, open, column === 0, column === columns - 1, row === 0, row === lines - 1).map((corner, place) => {
      const isCorner = [row === 0 && column === 0, row === 0 && column === columns - 1, row === lines - 1 && column === columns - 1, row === lines - 1 && column === 0][place];
      return isCorner ? r : Math.min(TIGHT * open, 9);
    });
    return {
      x: (column - (columns - 1) / 2) * (pw + GAP * open), y: (row - (lines - 1) / 2) * (ph + GAP * open), z: chosen * 46, w: pw, h: ph, deep: d,
      corners: base.map((corner) => mix(corner, isEnd ? Math.min(pw, ph) / 2 : corner, pressed)) as Corners,
      front: { color: '#f6f6f3' },
      back: { color: chosen > 0.4 || (inRange && t > from + 0.8) ? COBALT : SUN, paint: { color: SUN, far: inRange ? run(t, CUT.bars) : 0 }, art: (ctx) => faded(ctx, shown, () => day <= 30 && write(ctx, String(day), 0, 0, 42, chosen > 0.4 ? '#fff' : INK)) },
      side: chosen > 0.4 ? ROSE : EMBER, own: over(spring(t - wave, { long: 0.42, bounce: 0.2 }), 'y'),
    };
  });
}

const BARS = [0.42, 0.6, 0.5, 0.78, 0.66, 1, 0.84];
const TONES = [COBALT, LINGON, EMBER, SUN, SPRUCE, HEATHER, ROSE];
const SHADES = [SUN, COBALT, SUN, LINGON, SUN, ROSE, COBALT];
function bars(t: number, w: number, h: number, r: number, d: number): Part[] {
  const from = CUT.bars;
  const shut = share(t, END - 0.26, 0.2, ease.swing);
  const open = spring(t - from, SPRING.loose) * (1 - shut);
  const part = (w - GAP * 1.6 * open * 6) / 7;
  return BARS.map((value, index): Part => {
    const grow = spring(t - from - 0.16 - index * 0.05, SPRING.loose) * (1 - shut);
    const tallness = h * mix(1, value * 1.12, grow);
    const base = corners(r, open, index === 0, index === 6);
    const flipped = spring(t - from - 0.02 - index * 0.04, { long: 0.46, bounce: 0.16 });
    return {
      x: (index - 3) * (part + GAP * 1.6 * open), y: (h - tallness) / 2, z: grow * value * 40, w: part, h: tallness, deep: d,
      corners: [mix(base[0], 40, grow), mix(base[1], 40, grow), base[2], base[3]],
      front: { color: SUN }, back: { color: TONES[index]!, paint: { color: COBALT, far: run(t, END) } }, side: side(t < from + 0.12 ? EMBER : SHADES[index]!, SUN, run(t, END)), own: over(flipped, 'y'),
    };
  });
}

/** What is there at this moment, and how it hangs. */
export function chainParts(t: number): Part[] {
  const [w, h, r, d] = [wide(t), tall(t), round(t), deep(t)];
  if (t < CUT.button) return [{ x: 0, y: 0, w, h, corners: [r, r, r, r], deep: d, front: { color: COBALT }, side: SUN }];
  if (t < CUT.choice) return button(t, w, h, r, d);
  if (t < CUT.rows) return choice(t, w, h, r, d);
  if (t < CUT.days) return rows(t, w, h, r, d);
  if (t < CUT.bars) return days(t, w, h, r, d);
  if (t < END) return bars(t, w, h, r, d);
  return [{ x: 0, y: 0, w, h, corners: [r, r, r, r], deep: d, front: { color: COBALT }, side: SUN }];
}

const BLADES: { t: number; ways: ['x' | 'y', number][] }[] = [
  { t: CUT.button, ways: [['x', 0.235]] },
  { t: CUT.choice, ways: [['x', -1 / 6], ['x', 1 / 6]] },
  { t: CUT.rows, ways: [['y', -0.25], ['y', 0], ['y', 0.25]] },
  { t: CUT.days, ways: [...[-5, -3, -1, 1, 3, 5].map((n): ['x', number] => ['x', n / 14]), ...[-3, -1, 1, 3].map((n): ['y', number] => ['y', n / 10])] },
  { t: CUT.bars, ways: [-5, -3, -1, 1, 3, 5].map((n): ['x', number] => ['x', n / 14]) },
];
const STROKE = 0.17;

export const CHAIN_X = 960;
export const CHAIN_Y = 448;
export const CHAIN_SCALE = 1.13;

export function chain(ctx: Ctx): Scene {
  const start = (words.start = line('Start with one block', 'big start'));
  const lines = [
    caption('Cut it once.', CUT.button + 0.02, CUT.choice - 0.1),
    caption('Cut it again.', CUT.choice + 0.02, CUT.rows - 0.1),
    caption('And again.', CUT.rows + 0.02, CUT.days - 0.1),
    caption('Keep cutting.', CUT.days + 0.02, CUT.bars - 0.1),
    caption('That’s a whole interface.', CUT.bars + 0.02, END + 0.02),
  ];

  // What can be heard.
  cue(0.05, 'pop', { pitch: 0.7, gain: -2 });
  start.words.forEach((_, index) => cue(0.12 + index * 0.13, 'slide', { gain: -9 + index, pitch: 0.9 + index * 0.1, pan: 0.5 - index * 0.25 }));
  for (const { t, ways } of BLADES) {
    cue(t, ways.length > 3 ? 'bigcut' : 'cut', { pitch: 1 + (t / END) * 0.12 });
    ways.slice(1, 6).forEach((_, index) => cue(t + 0.035 * (index + 1), 'cut', { gain: -9, pitch: 1.1 + index * 0.07 }));
  }
  cue(CUT.button + 0.76, 'click');
  cue(CUT.button + 0.93, 'chime', { gain: -6 });
  [0, 1, 2].forEach((n) => cue(CUT.choice + 0.12 + n * 0.05, 'flip', { gain: -8, pitch: 1 + n * 0.1 }));
  cue(CUT.choice + 0.86, 'knock', { pitch: 1.2 });
  cue(CUT.rows + 0.46, 'pop', { gain: -5 });
  cue(CUT.rows + 0.98, 'thud', { gain: -7, pitch: 1.3 });
  [0, 1, 2, 3, 4].forEach((n) => cue(CUT.days + 0.55 + n * 0.055, 'tick', { gain: -3, pitch: 1 + n * 0.12 }));
  BARS.forEach((value, n) => cue(CUT.bars + 0.24 + n * 0.05, 'pop', { gain: -7, pitch: 0.7 + value * 0.7, pan: (n - 3) * 0.18 }));
  for (const t of [CUT.choice, CUT.rows, CUT.days, CUT.bars, END]) cue(t - 0.06, 'shut', { gain: -6 });

  return {
    from: 0,
    to: END,
    show(isOn) {
      start.root.style.visibility = isOn ? 'visible' : 'hidden';
      if (!isOn) lines.forEach((draw) => draw(-1));
    },
    draw(t) {
      const come = 0.25 + 0.75 * spring(t + 0.1, SPRING.loose);
      const pose: Pose = { x: CHAIN_X, y: CHAIN_Y + Math.sin(t * 1.9) * 5, turn: chainTurn(t), scale: come * CHAIN_SCALE, whole: [wide(t), tall(t)] };
      drawParts(ctx, chainParts(t), pose);
      for (const blade of BLADES) {
        const gone = (t - blade.t + STROKE * 0.55) / STROKE;
        if (gone <= 0 || gone >= 1.6) continue;
        const [w, h, d] = [wide(t), tall(t), deep(t) / 2 + 6];
        blade.ways.forEach(([way, place], index) => {
          const late = gone - index * 0.07;
          if (way === 'x') drawBlade(ctx, pose, [place * w, -h * 0.74, d], [place * w, h * 0.74, d], late);
          else drawBlade(ctx, pose, [-w * 0.66, place * h, d], [w * 0.66, place * h, d], late);
        });
      }
      // The words come from the right, far apart, and close up.
      start.root.style.visibility = t < CUT.button ? 'visible' : 'hidden';
      start.words.forEach((word, index) => {
        const came = spring(t + 0.24 - index * 0.13, { long: 0.62, bounce: 0.06 });
        const went = share(t, CUT.button - 0.36 + index * 0.03, 0.3, ease.in);
        word.style.translate = `${((1 - came) * (1300 + index * 260) - went * 1700).toFixed(1)}px 0`;
      });
      lines.forEach((draw) => draw(t));
    },
    // The words are the fastest thing here, and the last closing up. The rest is slower than it looks.
    blur: (t) => (t < 0.7 || (t > CUT.button - 0.4 && t < CUT.button) || t > END - 0.26 ? 8 : BLADES.some((blade) => t > blade.t - 0.15 && t < blade.t + 0.6) ? 4 : 2),
  };
}
