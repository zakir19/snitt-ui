'use client';

import { useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-polarizer-theme-dial{display:inline-flex;align-items:center;gap:12px;min-height:56px;padding-inline:10px 20px;border-radius:14px;background:var(--sp-card);border:1.5px solid var(--sp-edge);font-weight:600}
.sp-polarizer-theme-dial svg{flex:none;width:84px;height:48px;overflow:visible}
.sp-polarizer-theme-dial-glass{fill:var(--sp-soft);stroke:var(--sp-ink);stroke-width:1.5}
.sp-polarizer-theme-dial-lines{stroke:var(--sp-ink);stroke-width:1.4}
.sp-polarizer-theme-dial-turn{transform-box:view-box;transform-origin:54px 24px;rotate:var(--turn);transition:rotate var(--sp-loose)}
.sp-polarizer-theme-dial-dark{fill:light-dark(var(--sp-ink),#000);transition:opacity 260ms linear}
.sp-polarizer-theme-dial-notch{fill:var(--sp-tone);stroke:var(--sp-card);stroke-width:1.5}
.sp-polarizer-theme-dial-word{display:grid;min-width:4.2em;text-align:start}
.sp-polarizer-theme-dial-word>*{grid-area:1/1}
.sp-polarizer-theme-dial-word>:not([data-now]){visibility:hidden}
@media (prefers-reduced-motion:reduce){.sp-polarizer-theme-dial-turn{transition:none}}
`;

export type ThemeChoice = 'light' | 'system' | 'dark';

const CHOICES: readonly ThemeChoice[] = ['light', 'system', 'dark'];
/** Two filters let through what the angle between them allows: all at 0, half at 45, nothing at 90. */
const ANGLE = { light: 0, system: 45, dark: 90 };
const BLOCKED = { light: 0, system: 0.5, dark: 1 };

export interface PolarizerThemeDialProps extends Omit<ComponentProps<'button'>, 'value' | 'defaultValue' | 'children'> {
  /** The theme, when you keep it yourself. */
  value?: ThemeChoice;
  /** The theme it starts with. */
  defaultValue?: ThemeChoice;
  /** Called with the next theme. */
  onValueChange?: (value: ThemeChoice) => void;
  /** What it says for each theme, and in front of it for screen readers. */
  labels?: Record<ThemeChoice | 'name', string>;
}

/** Two polarising filters overlap. Turning one by a quarter shuts out the light where they cross: that is dark mode. */
export function PolarizerThemeDial({ value, defaultValue = 'light', onValueChange, labels = { name: 'Theme', light: 'Light', system: 'System', dark: 'Dark' }, className, onClick, ...props }: PolarizerThemeDialProps) {
  const [own, setOwn] = useState(defaultValue);
  const now = value ?? own;
  // It always turns on, never back, so every theme is a little further round.
  const [turned, setTurned] = useState({ to: now, rounds: 0 });
  if (turned.to !== now) setTurned({ to: now, rounds: turned.rounds + (ANGLE[now] < ANGLE[turned.to] ? 1 : 0) });
  const id = useId();
  // Both have their lines at the same places, so that they lie on one another when nothing is turned.
  const lines = (from: number) => Array.from({ length: 9 }, (_, at) => <path key={at} d={`M${from + at * 5} 0V48`} />);
  return (
    <>
      <Style name="polarizer-theme-dial">{css}</Style>
      <button
        type="button"
        {...props}
        className={classes('sp sp-polarizer-theme-dial', className)}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          const next = CHOICES[(CHOICES.indexOf(now) + 1) % CHOICES.length]!;
          setOwn(next);
          onValueChange?.(next);
        }}
      >
        <svg viewBox="0 0 84 48" aria-hidden="true">
          <clipPath id={`${id}a`}>
            <circle cx="30" cy="24" r="21" />
          </clipPath>
          <clipPath id={`${id}b`}>
            <circle cx="54" cy="24" r="21" />
          </clipPath>
          <circle className="sp-polarizer-theme-dial-glass" cx="30" cy="24" r="21" />
          <g className="sp-polarizer-theme-dial-lines" clipPath={`url(#${id}a)`}>
            {lines(10)}
          </g>
          <circle className="sp-polarizer-theme-dial-glass" cx="54" cy="24" r="21" fillOpacity=".55" />
          <g clipPath={`url(#${id}b)`}>
            <g className="sp-polarizer-theme-dial-turn sp-polarizer-theme-dial-lines" style={vars({ '--turn': `${turned.rounds * 180 + ANGLE[now]}deg` })}>
              {lines(35)}
            </g>
          </g>
          {/* Where they cross. */}
          <g clipPath={`url(#${id}a)`}>
            <circle className="sp-polarizer-theme-dial-dark" cx="54" cy="24" r="21" style={{ opacity: BLOCKED[now] }} />
          </g>
          <g className="sp-polarizer-theme-dial-turn" style={vars({ '--turn': `${turned.rounds * 180 + ANGLE[now]}deg` })}>
            <circle className="sp-polarizer-theme-dial-notch" cx="54" cy="3" r="4" />
          </g>
        </svg>
        <span className="sp-sr">{labels.name}: </span>
        <span className="sp-polarizer-theme-dial-word">
          {CHOICES.map((choice) => (
            <span key={choice} data-now={choice === now || undefined}>
              {labels[choice]}
            </span>
          ))}
        </span>
      </button>
    </>
  );
}
