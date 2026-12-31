/**
 * The small amount of colour maths the theme engine needs: OKLCH in, sRGB out,
 * and WCAG contrast measured on the same 8-bit values a browser paints.
 */
export interface Oklch {
  /** Lightness, 0 to 1. */
  l: number;
  /** Chroma, 0 to about 0.37 for colours sRGB can show. */
  c: number;
  /** Hue in degrees, 0 to 360. */
  h: number;
}

type Triple = readonly [number, number, number];

export const WHITE: Oklch = { l: 1, c: 0, h: 0 };

function toLinearSrgb({ l, c, h }: Oklch): Triple {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

function fromLinearSrgb([r, g, b]: Triple): Oklch {
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const bb = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  const c = Math.hypot(a, bb);
  const h = c < 1e-4 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return { l, c: c < 1e-4 ? 0 : c, h };
}

const encodeGamma = (value: number): number => {
  const clipped = Math.min(1, Math.max(0, value));
  return clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * clipped ** (1 / 2.4) - 0.055;
};

const decodeGamma = (value: number): number =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

/** The three 0 to 255 channels a browser paints for this colour. */
export function toRgb(color: Oklch): Triple {
  const [r, g, b] = toLinearSrgb(color);
  return [
    Math.round(encodeGamma(r) * 255),
    Math.round(encodeGamma(g) * 255),
    Math.round(encodeGamma(b) * 255),
  ];
}

export function toHex(color: Oklch): string {
  return `#${toRgb(color)
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

function luminance(color: Oklch): number {
  const [r, g, b] = toRgb(color);
  return (
    0.2126 * decodeGamma(r / 255) + 0.7152 * decodeGamma(g / 255) + 0.0722 * decodeGamma(b / 255)
  );
}

/** WCAG 2 contrast ratio, 1 to 21. */
export function contrast(a: Oklch, b: Oklch): number {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function isInSrgb(color: Oklch): boolean {
  return toLinearSrgb(color).every((channel) => channel >= -0.0001 && channel <= 1.0001);
}

/** The strongest chroma sRGB can show at this lightness and hue. */
export function maxChroma(l: number, h: number): number {
  let low = 0;
  let high = 0.4;
  for (let step = 0; step < 18; step += 1) {
    const middle = (low + high) / 2;
    if (isInSrgb({ l, c: middle, h })) low = middle;
    else high = middle;
  }
  return low;
}

const round = (value: number, places: number): number => Number(value.toFixed(places));

/**
 * Pulls a colour into sRGB by lowering chroma only, then rounds it to the
 * precision written to CSS so that contrast is measured on the shipped value.
 */
export function settle({ l, c, h }: Oklch): Oklch {
  const lightness = round(Math.min(1, Math.max(0, l)), 3);
  const hue = round(((h % 360) + 360) % 360, 1);
  const wanted = Math.max(0, round(c, 3));
  const chroma = isInSrgb({ l: lightness, c: wanted, h: hue })
    ? wanted
    : Math.min(wanted, Math.floor(maxChroma(lightness, hue) * 1000) / 1000);
  return { l: lightness, c: chroma, h: chroma === 0 ? 0 : hue };
}

export function formatOklch({ l, c, h }: Oklch, alpha?: number): string {
  const base = `${l} ${c} ${h}`;
  return alpha === undefined ? `oklch(${base})` : `oklch(${base} / ${alpha})`;
}

function hslToRgb(h: number, s: number, l: number): Triple {
  const amplitude = s * Math.min(l, 1 - l);
  const channel = (offset: number): number => {
    const k = (offset + h / 30) % 12;
    return l - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

const NUMBER = String.raw`([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)`;
const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const FUNCTIONAL = /^(oklch|rgba?|hsla?)\(\s*(.+?)\s*\)$/i;
const PART = new RegExp(`^${NUMBER}(%|deg)?$`, 'i');

function readParts(body: string): { value: number; unit: string }[] {
  // The part after a slash is alpha. Theme colours are opaque, so it is ignored.
  const [channels = ''] = body.split('/');
  return channels
    .trim()
    .split(/[\s,]+/)
    .slice(0, 3)
    .map((part) => {
      const match = PART.exec(part);
      if (!match) throw new Error(`Cannot read the colour part "${part}".`);
      return { value: Number(match[1]), unit: (match[2] ?? '').toLowerCase() };
    });
}

/** Reads hex, `rgb()`, `hsl()` or `oklch()`. Throws on anything else. */
export function parseColor(input: string): Oklch {
  const text = input.trim();

  if (HEX.test(text)) {
    let digits = text.slice(1);
    if (digits.length <= 4) digits = [...digits].map((digit) => digit + digit).join('');
    const channel = (start: number): number =>
      decodeGamma(Number.parseInt(digits.slice(start, start + 2), 16) / 255);
    return fromLinearSrgb([channel(0), channel(2), channel(4)]);
  }

  const match = FUNCTIONAL.exec(text);
  const parts = match?.[2] ? readParts(match[2]) : [];
  const [first, second, third] = parts;
  if (!match || !first || !second || !third) {
    throw new Error(
      `Cannot read the colour "${input}". Use hex, rgb(), hsl() or oklch(), for example "#1f55d6".`,
    );
  }

  const name = match[1]?.toLowerCase() ?? '';
  if (name === 'oklch') {
    return {
      l: first.unit === '%' ? first.value / 100 : first.value,
      c: second.unit === '%' ? (second.value / 100) * 0.4 : second.value,
      h: ((third.value % 360) + 360) % 360,
    };
  }
  if (name.startsWith('hsl')) {
    const rgb = hslToRgb(
      ((first.value % 360) + 360) % 360,
      second.value / 100,
      third.value / 100,
    );
    return fromLinearSrgb([decodeGamma(rgb[0]), decodeGamma(rgb[1]), decodeGamma(rgb[2])]);
  }
  const channel = ({ value, unit }: { value: number; unit: string }): number =>
    decodeGamma(unit === '%' ? value / 100 : value / 255);
  return fromLinearSrgb([channel(first), channel(second), channel(third)]);
}
