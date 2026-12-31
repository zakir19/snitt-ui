'use client';

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import { useFrame, useReducedMotion, type Frame } from '../kit/live.ts';
import { Style, classes } from '../kit/style.tsx';

const W = 320;
const H = 214;
const R = 26;

/** The way down: seconds, where the coin ends up, and whether it falls or rolls there. */
const ROUTE = [
  [0, 62, -34, 'fall'],
  [0.22, 62, 29, 'fall'],
  [0.3, 74, 20, 'hop'],
  [0.72, 250, 49, 'roll'],
  [0.92, 266, 82, 'fall'],
  [1, 252, 75, 'hop'],
  [1.46, 106, 108, 'roll'],
  [1.68, 72, 176, 'fall'],
  [1.82, 69, 158, 'hop'],
  [1.94, 68, 176, 'fall'],
  [2.02, 68, 171, 'hop'],
  [2.1, 68, 176, 'fall'],
] as const;
const END = 2.1;

function along(time: number): { x: number; y: number; turn: number } {
  let turn = 0;
  for (let i = 1; i < ROUTE.length; i += 1) {
    const [from, to] = [ROUTE[i - 1]!, ROUTE[i]!];
    const t = Math.min(1, Math.max(0, (time - from[0]) / (to[0] - from[0])));
    // A rolling coin gathers speed, a falling one more so, and a hop slows at its top.
    const ease = to[3] === 'roll' ? t ** 1.7 : t;
    const drop = to[3] === 'fall' ? t * t : to[3] === 'hop' ? t * (2 - t) : ease;
    const x = from[1] + (to[1] - from[1]) * ease;
    turn += (((x - from[1]) / R) * 180) / Math.PI;
    if (time <= to[0] || i === ROUTE.length - 1) return { x, y: from[2] + (to[2] - from[2]) * drop, turn };
  }
  return { x: 68, y: 176, turn };
}

const css = `
.sp-returned-coin{width:min(100%,${W}px);padding:18px 0 14px;border-radius:16px;background:var(--sp-card)}
.sp-returned-coin form{display:grid;gap:6px;padding-inline:20px}
.sp-returned-coin label{font-size:14px;font-weight:600}
.sp-returned-coin input{width:100%;height:46px;padding:0 14px;border:1.5px solid var(--sp-edge);border-radius:10px;font:600 18px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.14em}
.sp-returned-coin input::placeholder{color:var(--sp-quiet);opacity:.6}
.sp-returned-coin-machine{position:relative;direction:ltr;width:100%;aspect-ratio:${W}/${H};overflow:clip}
.sp-returned-coin svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sp-returned-coin-lip{z-index:2}
.sp-returned-coin-coin{position:absolute;z-index:1;width:${((R * 2) / W) * 100}%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;transition:scale var(--sp-press)}
.sp-returned-coin-coin svg{position:static}
.sp-returned-coin-coin:enabled:hover{scale:1.08}
.sp-returned-coin-coin:enabled:active{scale:.94}
.sp-returned-coin-note{min-height:2.8em;padding-inline:20px;font-size:14px;line-height:1.4;text-align:center;color:var(--sp-quiet)}
.sp-returned-coin-note[data-bad]{color:var(--sp-bad-ink);font-weight:600}
.sp-returned-coin-note[data-good]{color:var(--sp-good-ink);font-weight:600}
@media (prefers-reduced-motion:reduce){.sp-returned-coin-coin{transition:none}}
`;

export interface ReturnedCoinProps extends Omit<ComponentProps<'div'>, 'onSubmit'> {
  /** Name of the field. */
  label: string;
  /** How long a code is. It is checked as soon as it is complete. */
  length?: number;
  /** Says whether a code is good. */
  accept?: (code: string) => boolean;
  /** Said under the empty cup. */
  hint?: string;
  /** Said when the code came back. `{code}` is the code. */
  rejected?: string;
  /** Said when the code was taken. */
  accepted?: string;
}

/** A rejected code is rolled into a coin that rattles down a chute into the return cup, where a tap brings it back to edit. */
export function ReturnedCoin({ label, length = 7, accept = () => false, hint = 'Letters and numbers from the back of the card.', rejected = '{code} was not accepted. Tap the coin to fix it.', accepted = 'Added to your basket.', className, ...props }: ReturnedCoinProps) {
  const [value, setValue] = useState('');
  const [coin, setCoin] = useState<{ code: string; rolling: boolean } | null>(null);
  const [good, setGood] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const time = useRef(0);
  const calm = useReducedMotion();
  const id = useId();

  const wake = useFrame(root, ({ delta, still }: Frame) => {
    if (!coin?.rolling || !button.current) return false;
    time.current = still ? END : time.current + delta;
    const at = along(time.current);
    Object.assign(button.current.style, { left: `${(at.x / W) * 100}%`, top: `${(at.y / H) * 100}%` });
    button.current.style.rotate = `${at.turn}deg`;
    if (time.current >= END) setCoin({ ...coin, rolling: false });
    return true;
  });
  useEffect(() => wake(), [wake, coin]);

  const judge = (code: string): void => {
    if (!code) return;
    const ok = accept(code);
    setGood(ok);
    if (ok) return setCoin(null);
    time.current = calm ? END : 0;
    setValue('');
    setCoin({ code, rolling: !calm });
  };
  const back = (): void => {
    if (!coin) return;
    setValue(coin.code);
    setCoin(null);
    field.current?.focus();
  };

  return (
    <>
      <Style name="returned-coin">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-returned-coin', className)}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            judge(value);
          }}
        >
          <label htmlFor={id}>{label}</label>
          <input
            id={id}
            ref={field}
            value={value}
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            maxLength={length}
            placeholder={'•'.repeat(length)}
            readOnly={coin?.rolling}
            aria-invalid={!!coin}
            onChange={(event) => {
              const next = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, length);
              setGood(false);
              setValue(next);
              if (next.length === length) judge(next);
            }}
          />
        </form>
        <div className="sp-returned-coin-machine">
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {/* The window of the machine, and the hollow the coin ends up in. */}
            <rect x="12" y="8" width="296" height="204" rx="14" fill="var(--sp-soft)" />
            {/* The slot it comes out of, and the arched mouth of the cup. */}
            <rect x="34" y="12" width="56" height="7" rx="3.5" fill="var(--sp-ink)" />
            <path d="M22 196V176a46 40 0 0 1 92 0v20z" style={{ fill: 'light-dark(#5d626c,#07080a)' }} stroke="var(--sp-ink)" strokeWidth="3" />
            {/* Two ramps of folded sheet: a pale bed with a dark running edge. */}
            <path d="M24 56L246 80M296 105L98 138" stroke="var(--sp-edge)" strokeWidth="9" strokeLinecap="round" />
            <path d="M24 52L246 76M296 101L98 134" stroke="var(--sp-ink)" strokeWidth="4" strokeLinecap="round" />
            <path d="M300 26v66M24 102v32" stroke="var(--sp-edge)" strokeWidth="4" strokeLinecap="round" />
            {[40, 135, 230].map((x) => (
              <circle key={x} cx={x} cy={56 + (x - 24) * 0.108 + 12} r="2.5" fill="var(--sp-edge)" />
            ))}
            {[110, 200, 284].map((x) => (
              <circle key={x} cx={x} cy={105 + (296 - x) * 0.167 + 12} r="2.5" fill="var(--sp-edge)" />
            ))}
          </svg>
          {coin && (
            <button ref={button} type="button" className="sp-returned-coin-coin" style={coin.rolling ? { left: '19%', top: '-16%' } : { left: `${(68 / W) * 100}%`, top: `${(176 / H) * 100}%` }} disabled={coin.rolling} onClick={back} aria-label={`Edit ${coin.code}`}>
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="19" fill="var(--sp-2)" stroke="var(--sp-ink)" strokeWidth="1.5" />
                <circle cx="20" cy="20" r="9" fill="none" stroke="#161616" strokeWidth="1" opacity=".5" />
                <path d="M20 14l1.6 4.4 4.4 1.6-4.4 1.6L20 26l-1.6-4.4L14 20l4.4-1.6z" fill="#161616" />
                {/* The code is struck round the rim, like the legend of a coin. */}
                <path id={`${id}rim`} d="M20 33a13 13 0 1 1 .1 0" fill="none" />
                <text fontSize="7" fontWeight="800" letterSpacing=".6" textAnchor="middle" fill="#161616">
                  <textPath href={`#${id}rim`} startOffset="50%">
                    {coin.code}
                  </textPath>
                </text>
              </svg>
            </button>
          )}
          <svg className="sp-returned-coin-lip" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <path d="M20 186q48 16 96 0q-2 22 -24 22H44q-22 0 -24 -22z" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="2" />
            <path d="M50 202h36" stroke="var(--sp-edge)" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
        <p className="sp-returned-coin-note" role="status" data-bad={coin ? '' : undefined} data-good={good || undefined}>
          {good ? accepted : coin ? (coin.rolling ? '' : rejected.replace('{code}', coin.code)) : hint}
        </p>
      </div>
    </>
  );
}
