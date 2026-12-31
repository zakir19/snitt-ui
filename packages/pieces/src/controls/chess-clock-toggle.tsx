'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-chess-clock-toggle';

// lint-ok: physical - a clock face and its two plungers keep their sides in both directions
const css = `
${me}{--wood:light-dark(oklch(.63 .09 58),oklch(.46 .065 55));--wood-dark:light-dark(oklch(.45 .075 50),oklch(.33 .05 50));min-width:0;width:272px;margin:0;border:0;padding:0;direction:ltr}
${me} legend{width:100%;margin-block-end:12px;padding:0;text-align:center;font-weight:650}
${me}-clock{position:relative;height:222px}
${me}-cap{position:absolute;z-index:1;top:0;width:62px;height:64px;translate:0 16px;transition:translate var(--sp-press)}
${me}-cap::before{content:'';position:absolute;left:24px;top:14px;width:14px;height:52px;background:var(--sp-edge)}
${me}-cap::after{content:'';position:absolute;inset-inline:0;top:0;height:22px;border-radius:14px 14px 5px 5px;background:var(--sp-ink);box-shadow:inset 0 -5px 0 rgb(128 128 128/.35)}
${me}-cap[data-up]{translate:0 0}
${me}-body{position:absolute;inset-inline:0;bottom:0;height:184px;border-radius:18px;background:var(--wood);box-shadow:inset 0 -9px 0 var(--wood-dark)}
${me}-slot{position:absolute;left:22px;right:22px;top:8px;height:36px;border-radius:8px;background:var(--wood-dark)}
${me}-rocker{position:absolute;left:26px;right:26px;top:16px;height:8px;border-radius:4px;background:var(--sp-ink);transition:rotate var(--sp-press)}
${me}-clock[data-run=left] ${me}-rocker{rotate:5.6deg}
${me}-clock[data-run=right] ${me}-rocker{rotate:-5.6deg}
${me}-face{position:absolute;top:54px;width:114px;height:114px;border:6px solid var(--wood-dark);border-radius:50%;background:radial-gradient(circle,var(--sp-card) 0 41px,transparent 42px),repeating-conic-gradient(from -1.5deg,var(--sp-ink) 0 3deg,var(--sp-card) 3deg 30deg)}
${me}-hand{position:absolute;left:49.5px;bottom:51px;width:5px;height:30px;border-radius:3px;background:var(--sp-ink);transform-origin:50% calc(100% - 2.5px);rotate:var(--at);animation:sp-chess-clock-toggle-turn var(--lap) linear infinite paused}
${me}-hand[data-thin]{left:50.5px;width:3px;height:40px;background:var(--sp-bad);transform-origin:50% calc(100% - 1.5px);bottom:52.5px}
${me}-face::after{content:'';position:absolute;left:46px;top:46px;width:10px;height:10px;border-radius:50%;background:var(--sp-ink)}
${me}-face[data-run] ${me}-hand{animation-play-state:running}
${me} label{position:absolute;inset-block:0;width:50%}
${me} input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
${me} label:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:2px;border-radius:14px}
${me}-clock:has(label[data-side=left] input:not(:checked):active) ${me}-cap[data-side=right],${me}-clock:has(label[data-side=right] input:not(:checked):active) ${me}-cap[data-side=left]{translate:0 7px}
${me}-status{display:flex;justify-content:space-between;margin-block-start:10px}
${me}-status span{width:50%;text-align:center;font-size:15px;color:var(--sp-quiet)}
${me}-status span[data-run]{color:var(--sp-ink);font-weight:700}
@keyframes sp-chess-clock-toggle-turn{to{rotate:calc(var(--at) + 360deg)}}
@media (prefers-reduced-motion:reduce){${me}-cap,${me}-rocker{transition:none}${me} ${me}-hand{animation:none}}
@media (forced-colors:active){${me}-body,${me}-face{border:2px solid CanvasText}${me}-hand,${me}-cap::after,${me}-cap::before,${me}-rocker{background:CanvasText;forced-color-adjust:none}}
`;

export interface ChessClockToggleProps extends Omit<ComponentProps<'fieldset'>, 'onChange' | 'defaultValue'> {
  /** The question, above the clock. */
  legend: ReactNode;
  /** The two people, left and right. */
  players: readonly [string, string];
  /** Whose clock runs at the start. */
  defaultValue?: string;
  /** Said under the person whose clock runs, after the name. */
  running?: string;
  /** Called with the name of the person whose clock now runs. */
  onValueChange?: (player: string) => void;
}

/**
 * A toggle as a chess clock. The two plungers share a rocking bar, so pressing
 * your own pushes the other one up and starts the hands on that side only.
 */
export function ChessClockToggle({ legend, players, defaultValue, running = 'to move', onValueChange, className, ...props }: ChessClockToggleProps) {
  const name = useId();
  const [value, setValue] = useState(defaultValue ?? players[0]);
  const run = value === players[1] ? 'right' : 'left';
  const sides = ['left', 'right'] as const;

  return (
    <>
      <Style name="chess-clock-toggle">{css}</Style>
      <fieldset {...props} className={classes('sp sp-chess-clock-toggle', className)}>
        <legend>{legend}</legend>
        <div className="sp-chess-clock-toggle-clock" data-run={run}>
          {sides.map((side, index) => (
            <span key={side} className="sp-chess-clock-toggle-cap" data-side={side} data-up={run === side || undefined} style={{ left: index ? 182 : 28 }} aria-hidden="true" />
          ))}
          <div className="sp-chess-clock-toggle-body" aria-hidden="true">
            <span className="sp-chess-clock-toggle-slot">
              <span className="sp-chess-clock-toggle-rocker" />
            </span>
            {sides.map((side, index) => (
              <span key={side} className="sp-chess-clock-toggle-face" data-run={run === side || undefined} style={{ left: index ? 143 : 15 }}>
                <span className="sp-chess-clock-toggle-hand" style={vars({ '--at': index ? '-60deg' : '55deg', '--lap': '48s' })} />
                <span className="sp-chess-clock-toggle-hand" data-thin="" style={vars({ '--at': index ? '150deg' : '-10deg', '--lap': '4s' })} />
              </span>
            ))}
          </div>
          {/* You press your own side to hand over, so the radio for one player lies over the other one.
              The right half comes first: its radio starts the first player, so the arrows go in the order of the names. */}
          {[1, 0].map((index) => {
            const side = sides[index];
            const player = players[1 - index] ?? '';
            return (
              <label key={side} data-side={side} style={{ left: index ? '50%' : 0 }}>
                <input
                  type="radio"
                  name={name}
                  aria-label={`${player} ${running}`}
                  checked={value === player}
                  onChange={() => {
                    setValue(player);
                    onValueChange?.(player);
                  }}
                />
              </label>
            );
          })}
        </div>
        <div className="sp-chess-clock-toggle-status" aria-hidden="true">
          {sides.map((side, index) => (
            <span key={side} data-run={run === side || undefined}>
              {players[index]}
              {run === side ? ` ${running}` : ''}
            </span>
          ))}
        </div>
      </fieldset>
    </>
  );
}
