/*
 * A signature as data, and the pictures made from it. No React, so a server can
 * turn a stored signature into SVG too.
 */

/** A point of a stroke: across, down and how wide the ink is there. */
export type SignaturePoint = readonly [x: number, y: number, width: number];

export type SignatureStroke = readonly SignaturePoint[];

export type Signature =
  | { readonly kind: 'drawn'; readonly width: number; readonly height: number; readonly strokes: readonly SignatureStroke[] }
  | { readonly kind: 'typed'; readonly width: number; readonly height: number; readonly text: string };

/** Faces that look handwritten and are already on most devices. */
export const SIGNATURE_FONT = "'Segoe Script', 'Snell Roundhand', 'Bradley Hand', 'Dancing Script', cursive";

const n = (value: number): number => Math.round(value * 10) / 10;

/** Adds points along a curve through the stored ones, so fast strokes do not show corners. */
function smooth(stroke: SignatureStroke): SignaturePoint[] {
  const out: SignaturePoint[] = [];
  stroke.forEach((point, index) => {
    const next = stroke[index + 1];
    out.push(point);
    if (!next) return;
    const before = stroke[index - 1] ?? point;
    const after = stroke[index + 2] ?? next;
    const steps = Math.min(8, Math.floor(Math.hypot(next[0] - point[0], next[1] - point[1]) / 3));
    for (let step = 1; step < steps; step += 1) {
      const t = step / steps;
      // Catmull-Rom: the curve passes through every point that was drawn.
      const at = (axis: 0 | 1): number =>
        0.5 *
        (2 * point[axis] +
          (next[axis] - before[axis]) * t +
          (2 * before[axis] - 5 * point[axis] + 4 * next[axis] - after[axis]) * t * t +
          (3 * point[axis] - before[axis] - 3 * next[axis] + after[axis]) * t * t * t);
      out.push([at(0), at(1), point[2] + (next[2] - point[2]) * t]);
    }
  });
  return out;
}

/** The outline of a stroke of changing width, as one SVG path to be filled. */
export function strokePath(stroke: SignatureStroke): string {
  let path = '';
  let last: SignaturePoint | undefined;
  for (const point of smooth(stroke)) {
    const [x, y, width] = point;
    const r = width / 2;
    // A dot at every point and a band between them. All turn the same way, so they add up.
    path += `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(width)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-width)} 0Z`;
    if (last) {
      const [px, py, pw] = last;
      const length = Math.hypot(x - px, y - py);
      if (length > 0) {
        const ux = (y - py) / length;
        const uy = -(x - px) / length;
        const a = pw / 2;
        path += `M${n(px + ux * a)} ${n(py + uy * a)}L${n(x + ux * r)} ${n(y + uy * r)}L${n(x - ux * r)} ${n(y - uy * r)}L${n(px - ux * a)} ${n(py - uy * a)}Z`;
      }
    }
    last = point;
  }
  return path;
}

const escape = (text: string): string =>
  text.replace(/[&<>"]/g, (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]!);

const typedSize = (text: string, width: number): number => Math.round(Math.min(44, (width * 1.7) / Math.max(1, text.length)));

export interface SignatureImageOptions {
  /**
   * The ink.
   * @default 'black'
   */
  color?: string;
  /** A colour behind the ink. Without it the picture is see-through. */
  background?: string;
}

/** A complete SVG document of the signature. */
export function signatureToSvg(signature: Signature, { color = 'black', background }: SignatureImageOptions = {}): string {
  const { width, height } = signature;
  const behind = background ? `<rect width="100%" height="100%" fill="${escape(background)}"/>` : '';
  const ink =
    signature.kind === 'drawn'
      ? `<path fill="${escape(color)}" d="${signature.strokes.map(strokePath).join('')}"/>`
      : `<text x="${n(width / 2)}" y="${n(height * 0.68)}" text-anchor="middle" fill="${escape(color)}" font-family="${escape(SIGNATURE_FONT)}" font-size="${typedSize(signature.text, width)}">${escape(signature.text)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${behind}${ink}</svg>`;
}

/** The signature as a PNG, drawn in the browser. `scale` sets how sharp it is. */
export function signatureToPng(
  signature: Signature,
  { scale = 2, color = 'black', background }: SignatureImageOptions & { scale?: number } = {},
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(signature.width * scale);
  canvas.height = Math.round(signature.height * scale);
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('This browser cannot draw pictures.'));
  context.scale(scale, scale);
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, signature.width, signature.height);
  }
  context.fillStyle = color;
  if (signature.kind === 'drawn') {
    for (const stroke of signature.strokes) context.fill(new Path2D(strokePath(stroke)));
  } else {
    context.font = `${typedSize(signature.text, signature.width)}px ${SIGNATURE_FONT}`;
    context.textAlign = 'center';
    context.fillText(signature.text, signature.width / 2, signature.height * 0.68);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png');
  });
}
