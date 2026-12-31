import {
  contrast,
  formatOklch,
  maxChroma,
  parseColor,
  settle,
  WHITE,
  type Oklch,
} from './color.ts';

/**
 * Builds a full light and dark theme from one brand colour.
 *
 * Every text, icon and control colour is moved until it clears its WCAG ratio
 * on every surface it can sit on, so contrast holds for any brand colour
 * rather than for the ones we happened to try.
 */
export interface ThemeOptions {
  /** Brand colour as hex, `rgb()`, `hsl()` or `oklch()`. */
  brand?: string;
  /** Tint of the greys. `brand` borrows the brand hue, `none` is pure grey. */
  neutral?: 'cool' | 'warm' | 'brand' | 'none' | { hue: number; chroma: number };
  /** Corner radius of a control, in pixels. Surfaces scale from it. */
  radius?: number;
  /** Width of the gap sliced between the parts of one control, in pixels. */
  cut?: number;
  /** Scales padding, gaps and control heights together. */
  density?: Density;
  /** `high` raises text to 7:1 and control edges to 4.5:1. */
  contrast?: 'standard' | 'high';
}

export type Density = 'compact' | 'default' | 'roomy';

type Intent = 'primary' | 'success' | 'warning' | 'info' | 'destructive';

/** Base name is the solid fill. `ink` is for text on a page, card or soft fill. */
type IntentToken = Intent | `${Intent}-${'foreground' | 'hover' | 'soft' | 'ink' | 'edge'}`;

type SidebarToken = `sidebar${
  | ''
  | '-foreground'
  | '-primary'
  | '-primary-foreground'
  | '-accent'
  | '-accent-foreground'
  | '-border'
  | '-ring'}`;

export type ColorToken =
  | 'background'
  | 'foreground'
  | 'card'
  | 'card-foreground'
  | 'popover'
  | 'popover-foreground'
  | 'secondary'
  | 'secondary-foreground'
  | 'secondary-hover'
  | 'muted'
  | 'muted-foreground'
  | 'accent'
  | 'accent-foreground'
  | 'border'
  | 'input'
  | 'ring'
  | IntentToken
  | SidebarToken
  | `chart-${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;

export type ThemeMode = 'light' | 'dark';

export interface Theme {
  colors: Record<ThemeMode, Record<ColorToken, Oklch>>;
  shadows: Record<ThemeMode, { edge: string; key: string; ambient: string; overlay: string }>;
  shape: { radius: number; cut: number; cutRadius: number; spacing: number };
}

export const DEFAULT_THEME: Required<ThemeOptions> = {
  brand: 'oklch(0.5 0.2 262)',
  neutral: 'cool',
  radius: 10,
  cut: 2,
  density: 'default',
  contrast: 'standard',
};

const SPACING: Record<Density, number> = { compact: 0.22, default: 0.25, roomy: 0.285 };

const NEUTRALS = {
  cool: { hue: 260, chroma: 1 },
  warm: { hue: 75, chroma: 1 },
  none: { hue: 0, chroma: 0 },
} as const;

const STATUS: Record<Exclude<Intent, 'primary'>, Oklch> = {
  success: { l: 0.53, c: 0.14, h: 152 },
  warning: { l: 0.8, c: 0.16, h: 78 },
  info: { l: 0.52, c: 0.12, h: 235 },
  destructive: { l: 0.53, c: 0.2, h: 26 },
};

/**
 * Eight categorical colours in a fixed order. Each clears 3:1 on a card, and
 * neighbours stay apart under protanopia and deuteranopia (worst pair
 * delta E 17 in OKLab). Changing the order breaks that, so append, don't sort.
 */
const CHART: Record<ThemeMode, Oklch[]> = {
  light: [
    { l: 0.58, c: 0.183, h: 258 },
    { l: 0.655, c: 0.134, h: 92 },
    { l: 0.475, c: 0.198, h: 350 },
    { l: 0.64, c: 0.2, h: 145 },
    { l: 0.46, c: 0.158, h: 24 },
    { l: 0.64, c: 0.109, h: 195 },
    { l: 0.46, c: 0.2, h: 306 },
    { l: 0.64, c: 0.177, h: 47 },
  ],
  dark: [
    { l: 0.625, c: 0.2, h: 262 },
    { l: 0.69, c: 0.141, h: 92 },
    { l: 0.545, c: 0.2, h: 350 },
    { l: 0.69, c: 0.15, h: 155 },
    { l: 0.542, c: 0.2, h: 28 },
    { l: 0.69, c: 0.108, h: 178 },
    { l: 0.54, c: 0.2, h: 306 },
    { l: 0.685, c: 0.152, h: 52 },
  ],
};

/**
 * Moves lightness one way, as little as possible, until the colour clears
 * `ratio` on every surface.
 */
function fit(
  seed: Oklch,
  surfaces: readonly Oklch[],
  ratio: number,
  direction: 'darker' | 'lighter',
): Oklch {
  const clears = (color: Oklch): boolean =>
    surfaces.every((surface) => contrast(color, surface) >= ratio);
  const start = settle(seed);
  if (clears(start)) return start;

  let near = seed.l;
  let far = direction === 'darker' ? 0 : 1;
  let best = settle({ ...seed, l: far });
  for (let step = 0; step < 9; step += 1) {
    const l = (near + far) / 2;
    const candidate = settle({ ...seed, l });
    if (clears(candidate)) {
      best = candidate;
      far = l;
    } else {
      near = l;
    }
  }
  return best;
}

interface Solid {
  fill: Oklch;
  text: Oklch;
  hover: Oklch;
}

/**
 * Picks white or dark text for a filled control. A brand colour in the band
 * where neither reads well moves to whichever side is closer.
 */
function solid(seed: Oklch, mode: ThemeMode, ratio: number): Solid {
  const ink = settle({ l: 0.2, c: Math.min(0.04, seed.c * 0.25), h: seed.h });
  const withWhite = fit(seed, [WHITE], ratio, 'darker');
  const withInk = fit(seed, [ink], ratio, 'lighter');
  const useWhite = Math.abs(withWhite.l - seed.l) <= Math.abs(withInk.l - seed.l);

  if (useWhite) {
    // A very dark brand would sink into a dark page, so there it is lifted as far
    // as white text allows, up to a point where it still looks like the brand.
    const ceiling = fit({ ...seed, l: 0.62 }, [WHITE], ratio, 'darker').l;
    const floor = mode === 'dark' ? Math.min(0.53, ceiling) : 0;
    const fill = floor > withWhite.l ? settle({ ...seed, l: floor }) : withWhite;
    return { fill, text: WHITE, hover: settle({ ...fill, l: fill.l - 0.05 }) };
  }
  return { fill: withInk, text: ink, hover: settle({ ...withInk, l: Math.min(0.97, withInk.l + 0.04) }) };
}

function resolveNeutral(option: ThemeOptions['neutral'], brand: Oklch): { hue: number; chroma: number } {
  if (typeof option === 'object') return option;
  if (option === 'brand') return { hue: brand.h, chroma: brand.c < 0.02 ? 0 : 1.6 };
  return NEUTRALS[option ?? 'cool'];
}

function buildMode(
  mode: ThemeMode,
  brand: Oklch,
  neutral: { hue: number; chroma: number },
  high: boolean,
): Record<ColorToken, Oklch> {
  const light = mode === 'light';
  const grey = (l: number, c: number): Oklch =>
    settle({ l, c: c * neutral.chroma, h: neutral.hue });

  const background = light ? grey(0.953, 0.004) : grey(0.145, 0.006);
  const card = light ? WHITE : grey(0.222, 0.009);
  const popover = light ? WHITE : grey(0.25, 0.01);
  const muted = light ? grey(0.932, 0.005) : grey(0.268, 0.011);
  const secondary = light ? grey(0.915, 0.006) : grey(0.312, 0.012);
  const secondaryHover = light ? grey(0.876, 0.008) : grey(0.362, 0.013);
  const accent = light ? grey(0.924, 0.006) : grey(0.32, 0.012);
  const surfaces = [background, card, popover, muted];
  const away = light ? 'darker' : 'lighter';

  const textRatio = high ? 7 : 4.5;
  const edgeRatio = high ? 4.5 : 3;

  const foreground = light ? grey(0.205, 0.016) : grey(0.955, 0.005);
  const mutedForeground = fit(
    { l: light ? 0.49 : 0.72, c: 0.014 * neutral.chroma, h: neutral.hue },
    // Also under the pointer: the quiet line in a row is still read while the row is hovered.
    [...surfaces, secondary, secondaryHover, accent],
    textRatio,
    away,
  );
  const input = fit(
    { l: light ? 0.625 : 0.545, c: 0.012 * neutral.chroma, h: neutral.hue },
    surfaces,
    edgeRatio,
    away,
  );

  const intent = (name: Intent, seed: Oklch): Record<string, Oklch> => {
    const { fill, text, hover } = solid(seed, mode, high ? 7 : 4.5);
    const soft = light
      ? settle({ l: 0.94, c: Math.min(0.045, seed.c * 0.24), h: seed.h })
      : settle({ l: 0.3, c: Math.min(0.075, seed.c * 0.4), h: seed.h });
    const ink = fit(
      { l: light ? 0.46 : 0.8, c: Math.min(seed.c, light ? 0.17 : 0.12), h: seed.h },
      [...surfaces, secondary, secondaryHover, accent, soft],
      textRatio,
      away,
    );
    return {
      [name]: fill,
      [`${name}-foreground`]: text,
      [`${name}-hover`]: hover,
      [`${name}-soft`]: soft,
      [`${name}-ink`]: ink,
      [`${name}-edge`]: fit(fill, surfaces, edgeRatio, away),
    };
  };

  const primary = intent('primary', normaliseBrand(brand, mode));
  const ring = fit(
    { l: light ? 0.55 : 0.72, c: Math.min(brand.c, 0.19), h: brand.h },
    [...surfaces, secondary],
    Math.max(3, edgeRatio),
    away,
  );
  const border = light
    ? grey(high ? 0.72 : 0.88, 0.007)
    : grey(high ? 0.5 : 0.33, 0.012);

  const charts = Object.fromEntries(
    CHART[mode].map((color, index) => [`chart-${index + 1}`, settle(color)]),
  );

  return {
    background,
    foreground,
    card,
    'card-foreground': foreground,
    popover,
    'popover-foreground': foreground,
    ...primary,
    ...intent('success', STATUS.success),
    ...intent('warning', STATUS.warning),
    ...intent('info', STATUS.info),
    ...intent('destructive', STATUS.destructive),
    secondary,
    'secondary-foreground': foreground,
    'secondary-hover': secondaryHover,
    muted,
    'muted-foreground': mutedForeground,
    accent,
    'accent-foreground': foreground,
    border,
    input,
    ring,
    ...charts,
    sidebar: background,
    'sidebar-foreground': foreground,
    'sidebar-primary': primary['primary'],
    'sidebar-primary-foreground': primary['primary-foreground'],
    'sidebar-accent': secondary,
    'sidebar-accent-foreground': foreground,
    'sidebar-border': border,
    'sidebar-ring': ring,
  } as Record<ColorToken, Oklch>;
}

/** A black or white brand has to flip with the page or its buttons vanish. */
function normaliseBrand(brand: Oklch, mode: ThemeMode): Oklch {
  const isGrey = brand.c < 0.03;
  if (mode === 'dark' && isGrey && brand.l < 0.45) return { ...brand, l: 0.95 };
  if (mode === 'light' && isGrey && brand.l > 0.85) return { ...brand, l: 0.22 };
  if (mode === 'light' && brand.l > 0.93) return { ...brand, l: 0.88, c: Math.max(brand.c, 0.06) };
  return brand;
}

export function createTheme(options: ThemeOptions = {}): Theme {
  const settings = { ...DEFAULT_THEME, ...options };
  const parsed = parseColor(settings.brand);
  const brand: Oklch = { ...parsed, c: Math.min(parsed.c, maxChroma(parsed.l, parsed.h)) };
  const neutral = resolveNeutral(settings.neutral, brand);
  const high = settings.contrast === 'high';
  const tint = { c: 0.03 * Math.min(neutral.chroma, 1), h: neutral.hue };
  const radius = Math.max(0, settings.radius);
  const cut = Math.max(0, settings.cut);

  const shadow = (l: number, alpha: number): string =>
    formatOklch(settle({ l, ...tint }), alpha);

  return {
    colors: {
      light: buildMode('light', brand, neutral, high),
      dark: buildMode('dark', brand, neutral, high),
    },
    shadows: {
      light: {
        edge: shadow(0.25, 0.08),
        key: shadow(0.25, 0.1),
        ambient: shadow(0.25, 0.2),
        overlay: shadow(0.2, 0.42),
      },
      dark: {
        edge: shadow(0.95, 0.11),
        key: shadow(0.05, 0.5),
        ambient: shadow(0.05, 0.6),
        overlay: shadow(0.08, 0.66),
      },
    },
    shape: {
      radius,
      cut,
      // Without a gap the parts are joined, so their inner corners go square.
      cutRadius: cut === 0 ? 0 : Math.min(radius, Math.max(2, Math.round(radius * 0.3))),
      spacing: SPACING[settings.density],
    },
  };
}

/** The colour variables of one mode, ready to spread on a `style` attribute. */
export function themeColors(theme: Theme, mode: ThemeMode): Record<`--${string}`, string> {
  const shadows = theme.shadows[mode];
  return {
    ...Object.fromEntries(
      Object.entries(theme.colors[mode]).map(([name, color]) => [`--${name}`, formatOklch(color)]),
    ),
    '--shadow-edge': shadows.edge,
    '--shadow-key': shadows.key,
    '--shadow-ambient': shadows.ambient,
    '--overlay': shadows.overlay,
  };
}

/** The mode-independent variables: corners, the cut and density. */
export function themeShape(theme: Theme): Record<`--${string}`, string> {
  const { radius, cut, cutRadius, spacing } = theme.shape;
  return {
    '--radius': `${radius / 16}rem`,
    '--cut': `${cut}px`,
    '--cut-radius': `${cutRadius}px`,
    '--spacing': `${spacing}rem`,
  };
}

const block = (selector: string, values: Record<string, string>, indent = ''): string =>
  `${indent}${selector} {\n${Object.entries(values)
    .map(([name, value]) => `${indent}  ${name}: ${value};`)
    .join('\n')}\n${indent}}`;

export interface ThemeCssOptions {
  /** Selector for the light values and the shape. */
  selector?: string;
  /** Selector for the dark values. */
  darkSelector?: string;
}

/** Writes a theme as CSS you can paste into a stylesheet. */
export function themeToCss(
  theme: Theme,
  { selector = ':root', darkSelector = '.dark' }: ThemeCssOptions = {},
): string {
  return `${block(selector, {
    'color-scheme': 'light',
    ...themeShape(theme),
    ...themeColors(theme, 'light'),
  })}\n\n${block(darkSelector, { 'color-scheme': 'dark', ...themeColors(theme, 'dark') })}\n`;
}
