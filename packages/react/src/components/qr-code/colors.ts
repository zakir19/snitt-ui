/**
 * Whether a camera can read a pair of colours. Any CSS colour is painted on one
 * pixel first, so `oklch()` and resolved variables are measured as they show.
 */
type Rgba = [number, number, number, number];

let pixel: CanvasRenderingContext2D | null | undefined;

function toRgba(color: string): Rgba | undefined {
  pixel ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!pixel) return undefined;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = color;
  pixel.fillRect(0, 0, 1, 1);
  return [...pixel.getImageData(0, 0, 1, 1).data] as Rgba;
}

function luminance([r, g, b]: Rgba): number {
  const part = (value: number): number => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
}

/**
 * Dark modules on a light, solid ground with a contrast of at least 4. Many
 * scanners cannot read a code that is light on dark, however strong it is.
 */
export function readableByScanner(color: string, background: string): boolean {
  const front = toRgba(color);
  const back = toRgba(background);
  if (!front || !back) return true;
  if (back[3] < 250 || front[3] < 250) return false;
  const dark = luminance(front);
  const light = luminance(back);
  return light > dark && (light + 0.05) / (dark + 0.05) >= 4;
}
