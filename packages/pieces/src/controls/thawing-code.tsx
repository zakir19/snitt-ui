'use client';

import { useEffect, useId, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-thawing-code';

// lint-ok: physical - a block of ice and its puddle are the same from both sides
const css = `
${me}{display:grid;gap:10px;width:288px}
${me}>label{font-weight:600}
${me}-field{position:relative;direction:ltr;padding-block-end:10px}
${me}-cells{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:8px}
${me}-cell{position:relative;height:60px;border-block-end:3px solid var(--sp-edge)}
${me}-ice{position:absolute;inset:0 0 0;border:1.5px solid var(--sp-tone);border-radius:9px 9px 7px 7px;background:linear-gradient(115deg,transparent 18%,var(--sp-card) 20% 30%,transparent 32% 38%,var(--sp-card) 40% 44%,transparent 46%),var(--sp-tone-soft);animation:sp-thawing-code-melt var(--life) var(--wait) linear forwards}
${me}-cell:nth-child(even) ${me}-ice{animation-name:sp-thawing-code-lean}
/* A fresh block freezes from the ground up before it starts to thaw. */
${me}[data-round] ${me}-ice{animation:sp-thawing-code-freeze var(--sp-pop) calc(var(--i)*40ms) backwards,sp-thawing-code-melt var(--life) var(--wait) linear forwards}
${me}[data-round] ${me}-cell:nth-child(even) ${me}-ice{animation-name:sp-thawing-code-freeze,sp-thawing-code-lean}
${me}-puddle{position:absolute;left:-5px;right:-5px;bottom:-9px;height:7px;border-radius:50%;background:var(--sp-tone);opacity:.4;scale:.2 1;animation:sp-thawing-code-pool var(--life) var(--wait) linear forwards}
${me}-drip{position:absolute;bottom:2px;right:2px;width:4px;height:6px;border-radius:50% 50% 50% 50%/65% 65% 35% 35%;background:var(--sp-tone);opacity:0;animation:sp-thawing-code-drip 2.3s calc(var(--i)*.7s + 1s) ease-in infinite}
${me}-digit{position:absolute;inset:0;display:grid;place-items:center;font-size:28px;font-weight:700;font-variant-numeric:tabular-nums}
${me}-cell[data-here]::after{content:'';position:absolute;inset:-4px -3px -7px;border-radius:11px;outline:2px solid var(--sp-ring);opacity:0}
${me}-field:has(input:focus-visible) ${me}-cell[data-here]::after{opacity:1}
${me} input{position:absolute;inset:0;width:100%;opacity:0;cursor:text}
${me}-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:14px;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
${me}[data-gone] ${me}-foot>span{color:var(--sp-bad-ink);font-weight:600}
${me}[data-gone] ${me}-drip{animation:none}
${me}-foot button{flex:none;white-space:nowrap;min-height:44px;padding-inline:14px;border:1.5px solid var(--sp-edge);border-radius:10px;font-weight:600;color:var(--sp-ink);transition:scale var(--sp-press),background-color 160ms,color 160ms}
${me}-foot button:active{scale:.95}
${me}[data-gone] ${me}-foot button{background:var(--sp-tone);border-color:var(--sp-tone);color:var(--sp-on-tone)}
@keyframes sp-thawing-code-melt{25%{inset:6px 1px 0;border-radius:15px 11px 6px 6px}55%{inset:19px -1px 0 0;border-radius:19px 16px 5px 5px}80%{inset:36px -2px 0;border-radius:20px 23px 4px 4px}100%{inset:53px -3px 0;border-radius:50% 50% 3px 3px/100% 100% 3px 3px;opacity:.7}}
@keyframes sp-thawing-code-lean{25%{inset:5px 0 0 1px;border-radius:10px 17px 6px 6px}55%{inset:22px 0 0 -1px;border-radius:15px 21px 5px 5px}80%{inset:39px -2px 0;border-radius:24px 18px 4px 4px}100%{inset:54px -3px 0;border-radius:50% 50% 3px 3px/100% 100% 3px 3px;opacity:.7}}
@keyframes sp-thawing-code-freeze{from{inset:53px -3px 0;border-radius:18px 18px 3px 3px}}
@keyframes sp-thawing-code-pool{50%{scale:.85 1}100%{scale:1.12 1.2;opacity:.55}}
@keyframes sp-thawing-code-drip{0%{translate:0 -5px;opacity:0;scale:.4}45%{translate:0 -3px;opacity:1;scale:1}80%,100%{translate:0 7px;opacity:0;scale:.8 1.3}}
@media (prefers-reduced-motion:reduce){${me}-cells ${me}-cell ${me}-ice{animation:none}${me}-puddle,${me}-drip{animation:none}${me}-drip{display:none}${me}[data-gone] ${me}-ice{opacity:0}${me}-foot button{transition:none}}
@media (forced-colors:active){${me}-ice{border-color:GrayText}${me}-cell{border-color:CanvasText}}
`;

export interface ThawingCodeProps extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'type'> {
  /** Name of the field. */
  label: string;
  /** How many digits the code has. */
  length?: number;
  /** How long a code lasts. */
  seconds?: number;
  /** Called with the whole code once every box is filled. */
  onComplete?: (code: string) => void;
  /** Called when a new code is asked for. */
  onResend?: () => void;
  /** Words under the boxes. `{time}` is what is left, as minutes and seconds. */
  labels?: { left: string; gone: string; again: string };
}

/** Boxes for a one-time code, frozen into blocks of ice that melt while the code runs out. */
export function ThawingCode({ label, length = 6, seconds = 60, onComplete, onResend, labels = { left: 'Expires in {time}', gone: 'Code expired', again: 'Send a new code' }, className, onChange, ...props }: ThawingCodeProps) {
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(seconds);
  const [round, setRound] = useState(0);
  const id = useId();

  useEffect(() => {
    if (!left) return;
    const next = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(next);
  }, [left]);

  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <>
      <Style name="thawing-code">{css}</Style>
      <div data-gone={!left || undefined} data-round={round || undefined} className={classes('sp sp-thawing-code', className)} style={vars({ '--life': `${seconds}s`, '--wait': round ? '420ms' : '0s', '--n': length })}>
        <label htmlFor={id}>{label}</label>
        <div className="sp-thawing-code-field">
          <div className="sp-thawing-code-cells" aria-hidden="true">
            {Array.from({ length }, (_, index) => (
              <span key={`${round} ${index}`} className="sp-thawing-code-cell" data-here={index === Math.min(code.length, length - 1) || undefined} style={vars({ '--i': index })}>
                <span className="sp-thawing-code-puddle" />
                <span className="sp-thawing-code-ice" />
                <span className="sp-thawing-code-drip" />
                <span className="sp-thawing-code-digit">{code[index]}</span>
              </span>
            ))}
          </div>
          <input
            {...props}
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={length}
            value={code}
            aria-invalid={!left}
            aria-describedby={`${id}time`}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, '').slice(0, length);
              setCode(next);
              onChange?.(event);
              if (next.length === length && left) onComplete?.(next);
            }}
          />
        </div>
        <div className="sp-thawing-code-foot">
          <span id={`${id}time`}>{left ? labels.left.replace('{time}', time) : labels.gone}</span>
          <button
            type="button"
            onClick={() => {
              setRound(round + 1);
              setLeft(seconds);
              setCode('');
              onResend?.();
            }}
          >
            {labels.again}
          </button>
        </div>
        <span className="sp-sr" role="status">
          {left ? '' : labels.gone}
        </span>
      </div>
    </>
  );
}
