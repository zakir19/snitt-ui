import { describe, expect, it } from 'vitest';
import { contrast, parseColor, settle, toHex, type Oklch } from './color.ts';
import { createTheme, themeToCss, type ColorToken, type ThemeMode } from './create-theme.ts';

const MODES: ThemeMode[] = ['light', 'dark'];
const INTENTS = ['primary', 'success', 'warning', 'info', 'destructive'] as const;

/** Every pair the components actually paint, with the ratio it has to clear. */
function pairs(text: number, edge: number): [ColorToken, ColorToken, number][] {
  const surfaces: ColorToken[] = ['background', 'card', 'popover', 'muted'];
  const fills: ColorToken[] = [...surfaces, 'secondary', 'accent'];
  return [
    ...fills.map((s): [ColorToken, ColorToken, number] => ['foreground', s, 7]),
    ...[...fills, 'secondary-hover' as const].map((s): [ColorToken, ColorToken, number] => ['muted-foreground', s, text]),
    ...surfaces.map((s): [ColorToken, ColorToken, number] => ['input', s, edge]),
    ...[...surfaces, 'secondary' as const].map((s): [ColorToken, ColorToken, number] => ['ring', s, 3]),
    ...INTENTS.flatMap((intent): [ColorToken, ColorToken, number][] => [
      [`${intent}-foreground`, intent, text],
      [`${intent}-foreground`, `${intent}-hover`, text],
      [`${intent}-ink`, `${intent}-soft`, text],
      ...[...fills, 'secondary-hover' as const].map((s): [ColorToken, ColorToken, number] => [`${intent}-ink`, s, text]),
      ...surfaces.map((s): [ColorToken, ColorToken, number] => [`${intent}-edge`, s, edge]),
    ]),
    ...([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n): [ColorToken, ColorToken, number] => [`chart-${n}`, 'card', 3]),
  ];
}

function failures(brand: string, level: 'standard' | 'high' = 'standard', neutral?: 'brand' | 'warm' | 'none') {
  const theme = createTheme({ brand, contrast: level, neutral });
  const list = level === 'high' ? pairs(7, 4.5) : pairs(4.5, 3);
  return MODES.flatMap((mode) =>
    list
      .map(([front, back, minimum]) => {
        const colors = theme.colors[mode];
        return { brand, mode, front, back, minimum, ratio: contrast(colors[front], colors[back]) };
      })
      .filter(({ ratio, minimum }) => ratio < minimum),
  );
}

describe('createTheme', () => {
  it('keeps every colour pair readable for any brand hue, lightness and strength', () => {
    const broken = [];
    for (let hue = 0; hue < 360; hue += 6) {
      for (const l of [0.12, 0.35, 0.5, 0.58, 0.7, 0.88, 0.98]) {
        for (const c of [0, 0.1, 0.3]) broken.push(...failures(`oklch(${l} ${c} ${hue})`));
      }
    }
    expect(broken).toEqual([]);
  });

  it('keeps the promise when the greys are tinted and in high contrast', () => {
    const broken = [];
    for (let hue = 0; hue < 360; hue += 20) {
      for (const l of [0.2, 0.5, 0.8]) {
        broken.push(...failures(`oklch(${l} 0.2 ${hue})`, 'standard', 'brand'));
        broken.push(...failures(`oklch(${l} 0.2 ${hue})`, 'high', 'warm'));
      }
    }
    expect(broken).toEqual([]);
  });

  it('keeps a brand colour that already works', () => {
    const brand = '#1f55d6';
    expect(toHex(createTheme({ brand }).colors.light.primary)).toBe(brand);
  });

  it('flips a black brand to white in dark mode so its buttons stay visible', () => {
    const { colors } = createTheme({ brand: '#000' });
    expect(colors.light.primary.l).toBeLessThan(0.3);
    expect(colors.dark.primary.l).toBeGreaterThan(0.9);
  });

  it('squares the inner corners when there is no cut', () => {
    expect(createTheme({ cut: 0 }).shape.cutRadius).toBe(0);
    expect(createTheme({ cut: 2, radius: 10 }).shape.cutRadius).toBe(3);
  });

  it('writes light and dark blocks as CSS', () => {
    const css = themeToCss(createTheme(), { selector: '.brand', darkSelector: '.dark .brand' });
    expect(css).toContain('.brand {\n  color-scheme: light;\n  --radius: 0.625rem;');
    expect(css).toContain('.dark .brand {\n  color-scheme: dark;');
    expect(css).not.toContain('NaN');
  });
});

describe('parseColor', () => {
  it.each([
    ['#3366cc', '#3366cc'],
    ['#36c', '#3366cc'],
    ['#3366ccff', '#3366cc'],
    ['rgb(51, 102, 204)', '#3366cc'],
    ['rgb(20% 40% 80% / 0.5)', '#3366cc'],
    ['hsl(220 60% 50%)', '#3366cc'],
  ])('reads %s', (input, hex) => {
    expect(toHex(parseColor(input))).toBe(hex);
  });

  it('round-trips oklch', () => {
    expect(settle(parseColor('oklch(52% 0.19 262deg)'))).toEqual<Oklch>({ l: 0.52, c: 0.19, h: 262 });
  });

  it.each(['', 'blue-ish', '#12', 'rgb(1 2)', 'oklch(a b c)'])('rejects %j with a helpful message', (input) => {
    expect(() => parseColor(input)).toThrow(/Cannot read the colour/);
  });
});
