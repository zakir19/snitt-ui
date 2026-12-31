/**
 * A canvas and a shader cannot read CSS variables. This turns the colours of
 * the theme, or any colour you can write in CSS, into something they can use,
 * and says when the theme changes.
 */

export const TOKENS = ['ink', 'paper', 'card', 'soft', 'line', 'edge', 'quiet', 'tone', 'on-tone', 'tone-soft', 'tone-ink', 'good', 'bad'] as const;

export type Token = (typeof TOKENS)[number];

export type Colors = Record<Token, string> & {
  /** The eight colours of the charts, in their fixed order. */
  series: string[];
  /** Whether the page is dark, for materials that look different at night. */
  dark: boolean;
};

/** What a CSS colour comes out as on this element, variables and all. */
export function resolveColor(element: HTMLElement, color: string): string {
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  probe.style.color = color;
  // Inside the element, so a dark section in a light page gives dark colours.
  const place = element instanceof HTMLCanvasElement ? (element.parentElement ?? element) : element;
  place.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved;
}

export function readColors(element: HTMLElement): Colors {
  const colors = Object.fromEntries(TOKENS.map((token) => [token, resolveColor(element, `var(--sp-${token})`)])) as unknown as Colors;
  colors.series = Array.from({ length: 8 }, (_, index) => resolveColor(element, `var(--sp-${index + 1})`));
  colors.dark = toRgb(colors.paper)[1] < 0.5;
  return colors;
}

let pixel: CanvasRenderingContext2D | null | undefined;

/** Red, green and blue from 0 to 1, for a shader. */
export function toRgb(color: string): [number, number, number] {
  pixel ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  if (!pixel) return [0, 0, 0];
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = color;
  pixel.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = pixel.getImageData(0, 0, 1, 1).data;
  return [red / 255, green / 255, blue / 255];
}

/** The same colour, more or less see-through. */
export function fade(color: string, opacity: number): string {
  return `color-mix(in oklab, ${color} ${Math.round(opacity * 100)}%, transparent)`;
}

/** Calls back when the page changes between light and dark or gets another theme. */
export function watchTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  for (const element of [document.documentElement, document.body]) {
    observer.observe(element, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode'] });
  }
  const dark = matchMedia('(prefers-color-scheme: dark)');
  dark.addEventListener('change', onChange);
  return () => {
    observer.disconnect();
    dark.removeEventListener('change', onChange);
  };
}
