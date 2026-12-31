import { parseColor, type Color } from 'react-aria-components';
import { contrast, formatOklch, maxChroma, parseColor as parseOklch, toHex, type Oklch } from '../../theme/color.ts';

export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';

export interface Rgba {
  r: number;
  g: number;
  b: number;
  /** 0 to 1. */
  a: number;
}

const clamp = (value: number, max: number): number => Math.min(max, Math.max(0, value));
const byte = (value: number): string => Math.round(value).toString(16).padStart(2, '0');

/** The alpha written after the slash of `oklch()`. */
function alphaOf(text: string): number {
  const part = /\/([^)]*)\)/.exec(text)?.[1];
  if (!part?.trim()) return 1;
  const number = Number.parseFloat(part);
  if (Number.isNaN(number)) return 1;
  return clamp(part.includes('%') ? number / 100 : number, 1);
}

/**
 * Reads what people paste: hex with or without `#`, `rgb()`, `hsl()` or
 * `oklch()`, each with or without alpha. Returns `null` for anything else. The
 * colour is kept as hue, saturation and brightness, so a grey keeps its hue.
 */
export function readColor(text: string): Color | null {
  let source = text.trim().replace(/;$/, '');
  if (/^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(source)) source = `#${source}`;
  // React Aria reads the comma separated forms only, so the spaces become commas.
  source = source.replace(/^(rgb|hsl)a?\(([^,]*)\)$/i, (_, name: string, body: string) => {
    const parts = body.trim().split(/[\s/]+/);
    if (parts.length === 4 && parts[3]!.endsWith('%')) parts[3] = String(Number.parseFloat(parts[3]!) / 100);
    return `${name}${parts.length === 4 ? 'a' : ''}(${parts.join(', ')})`;
  });
  try {
    if (!/^oklch\(/i.test(source)) return parseColor(source).toFormat('hsba');
    const { l, c, h } = parseOklch(source);
    // Past what a screen can show, chroma gives way and hue stays.
    const shown = { l, c: Math.min(c, maxChroma(l, h)), h };
    const solid = parseColor(toHex(shown)).toFormat('hsba');
    return solid.withChannelValue('alpha', alphaOf(source));
  } catch {
    return null;
  }
}

export function toRgba(color: Color): Rgba {
  const rgb = color.toFormat('rgba');
  return {
    r: Math.round(rgb.getChannelValue('red')),
    g: Math.round(rgb.getChannelValue('green')),
    b: Math.round(rgb.getChannelValue('blue')),
    a: Math.round(color.getChannelValue('alpha') * 100) / 100,
  };
}

export function fromRgba({ r, g, b, a }: Rgba): Color {
  return parseColor(`#${byte(clamp(r, 255))}${byte(clamp(g, 255))}${byte(clamp(b, 255))}`)
    .toFormat('hsba')
    .withChannelValue('alpha', clamp(a, 1));
}

/** `#1f55d6`, with two more digits when it is see-through. */
export function hexOf(color: Color): string {
  const { r, g, b, a } = toRgba(color);
  return `#${byte(r)}${byte(g)}${byte(b)}${a < 1 ? byte(a * 255) : ''}`;
}

export function oklchOf(color: Color): Oklch {
  const { l, c, h } = parseOklch(hexOf(color).slice(0, 7));
  const grey = c < 0.0005;
  return { l: Number(l.toFixed(3)), c: grey ? 0 : Number(c.toFixed(3)), h: grey ? 0 : Number(h.toFixed(1)) };
}

export function writeColor(color: Color, format: ColorFormat): string {
  const { r, g, b, a } = toRgba(color);
  if (format === 'rgb') return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`; // lint-ok: raw-color - writes a value
  if (format === 'oklch') return formatOklch(oklchOf(color), a < 1 ? a : undefined);
  if (format === 'hsl') {
    const hsl = color.toFormat('hsla');
    const [h, s, l] = (['hue', 'saturation', 'lightness'] as const).map((channel) =>
      Math.round(hsl.getChannelValue(channel)),
    );
    return a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`; // lint-ok: raw-color - writes a value
  }
  return hexOf(color);
}

/**
 * The WCAG 2 contrast of a colour on a background, after mixing in whatever
 * shows through. Cut off, not rounded, so 4.496 never reads as a pass.
 */
export function contrastOn(color: Color, background: Color): number {
  const top = toRgba(color);
  const under = toRgba(background);
  const mix = (over: number, below: number): number => over * top.a + below * (1 - top.a);
  const mixed = fromRgba({ r: mix(top.r, under.r), g: mix(top.g, under.g), b: mix(top.b, under.b), a: 1 });
  const ratio = contrast(parseOklch(hexOf(mixed)), parseOklch(hexOf(background).slice(0, 7)));
  return Math.floor(ratio * 100 + 1e-6) / 100;
}
