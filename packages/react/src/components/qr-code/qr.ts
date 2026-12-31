/** The drawing of a QR code: which squares there are, and their outlines. */
import { encode } from 'uqr';

export type QRCodeShape = 'square' | 'rounded' | 'dots';
export type QRCodeLevel = 'L' | 'M' | 'Q' | 'H';

/** Empty modules around the code. Scanners need four to find it. */
export const QUIET = 4;

export interface QRDrawing {
  /** Width and height in modules, without the quiet zone. */
  count: number;
  /** The data squares. */
  modules: string;
  /** The three big squares in the corners. Fill with `evenodd`. */
  finders: string;
  /** The side of the hole for a logo, in modules. Zero when there is none. */
  hole: number;
}

const rect = (x: number, y: number, side: number, r: number): string => {
  const arc = (dx: number, dy: number): string => (r ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : '');
  const line = side - 2 * r;
  return `M${x + r} ${y}h${line}${arc(r, r)}v${line}${arc(-r, r)}h${-line}${arc(-r, -r)}v${-line}${arc(r, -r)}z`;
};

/** A ring with a square in it. */
function finder(x: number, y: number, shape: QRCodeShape): string {
  const [outer, inner, eye] = { square: [0, 0, 0], rounded: [2, 1.25, 0.75], dots: [2.5, 1.75, 1.5] }[shape] as [number, number, number];
  return rect(x, y, 7, outer) + rect(x + 1, y + 1, 5, inner) + rect(x + 2, y + 2, 3, eye);
}

/** One module. Its corners round only where nothing touches them, so runs flow into one. */
function blob(x: number, y: number, isDark: (x: number, y: number) => boolean): string {
  const r = 0.5;
  const up = isDark(x, y - 1);
  const down = isDark(x, y + 1);
  const left = isDark(x - 1, y);
  const right = isDark(x + 1, y);
  const tl = up || left ? 0 : r;
  const tr = up || right ? 0 : r;
  const br = down || right ? 0 : r;
  const bl = down || left ? 0 : r;
  const arc = (radius: number, dx: number, dy: number): string => (radius ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : '');
  return `M${x + tl} ${y}H${x + 1 - tr}${arc(tr, r, r)}V${y + 1 - br}${arc(br, -r, r)}H${x + bl}${arc(bl, -r, -r)}V${y + tl}${arc(tl, r, -r)}z`;
}

/** Throws when the value is too long for any QR code. */
export function drawQR(value: string, ecc: QRCodeLevel, shape: QRCodeShape, logo: boolean): QRDrawing {
  // A logo hides modules, so only the strongest level is safe under one.
  const { data, size: count } = encode(value, { ecc: logo ? 'H' : ecc, border: 0 });
  let hole = 0;
  if (logo) {
    hole = Math.round(count * 0.22);
    if (hole % 2 === 0) hole += 1;
    hole = Math.max(5, hole);
  }
  const from = (count - hole) / 2;
  const inFinder = (x: number, y: number): boolean => (x < 7 && (y < 7 || y >= count - 7)) || (y < 7 && x >= count - 7);
  const isDark = (x: number, y: number): boolean =>
    Boolean(data[y]?.[x]) && !inFinder(x, y) && !(hole && x >= from && x < from + hole && y >= from && y < from + hole);

  let modules = '';
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (!isDark(x, y)) continue;
      if (shape === 'rounded') modules += blob(x, y, isDark);
      else if (shape === 'dots') modules += `M${x + 0.5} ${y + 0.08}a.42 .42 0 1 1 0 .84a.42 .42 0 1 1 0-.84z`;
      else modules += `M${x} ${y}h1v1h-1z`;
    }
  }
  return { count, modules, hole, finders: finder(0, 0, shape) + finder(count - 7, 0, shape) + finder(0, count - 7, shape) };
}
