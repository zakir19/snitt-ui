'use client';

import { useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const DOORS = 5;
const DEPTH = 92;
const ARCH = 'M22 226V102a78 78 0 0 1 156 0V226Z';

const css = `
.sp-doors-behind{display:grid;gap:12px;width:min(100%,300px);color:var(--sp-ink)}
.sp-doors-behind-vault{position:relative;width:100%;aspect-ratio:200/232;perspective:430px;perspective-origin:50% 56%;direction:ltr;border-radius:14px;overflow:hidden;isolation:isolate;background:var(--sp-soft)}
.sp-doors-behind-layer{position:absolute;inset:0;width:100%;height:100%;overflow:visible;transform:translateZ(var(--z))}
.sp-doors-behind-wall{fill:color-mix(in oklab,#000 var(--shade),var(--sp-soft));stroke:light-dark(var(--sp-ink),var(--sp-edge));stroke-width:2.5}
.sp-doors-behind-stone{fill:none;stroke:var(--sp-edge);stroke-width:14;stroke-dasharray:1.5 21}
.sp-doors-behind-leaf{position:absolute;inset:0;transform-origin:var(--hinge) 50%;transform:translateZ(var(--z)) rotateY(var(--open));opacity:0;transition:transform 380ms cubic-bezier(.3,0,.5,1) var(--delay),opacity 120ms linear calc(var(--delay) + 260ms)}
.sp-doors-behind-leaf[data-shut]{transform:translateZ(var(--z)) rotateY(0deg);opacity:1;transition:transform 440ms linear(0,.03,.12,.28,.5,.76,1,.962,.95,.962,1,.99,1) var(--delay),opacity 90ms linear var(--delay)}
.sp-doors-behind-leaf svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.sp-doors-behind-frame{fill:none;stroke:var(--c);stroke-width:6;stroke-linejoin:round}
.sp-doors-behind-bar{fill:none;stroke:var(--c);stroke-width:4}
.sp-doors-behind-lock{fill:var(--sp-tone);stroke:light-dark(var(--sp-ink),#000);stroke-width:2}
.sp-doors-behind-box{fill:var(--sp-2);stroke:light-dark(var(--sp-ink),#000);stroke-width:3;stroke-linejoin:round}
.sp-doors-behind input{width:100%;min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid var(--sp-edge);background:var(--sp-card)}
.sp-doors-behind label{font-size:14px;font-weight:600;display:grid;gap:6px}
.sp-doors-behind-say{font-size:14px;min-height:1.5em;margin:0;display:flex;justify-content:space-between;gap:8px}
.sp-doors-behind-say span{color:var(--sp-quiet);font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.sp-doors-behind .sp-doors-behind-leaf{transform:translateZ(var(--z));transition:opacity 200ms}}
@media (forced-colors:active){.sp-doors-behind-frame,.sp-doors-behind-bar{stroke:CanvasText}}
`;

const COMMON = /pass|word|1234|qwert|admin|letme|welcome|abc/i;
const WORDS = ['No doors yet', 'Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

/** A rough measure: how many guesses the length and mix allow, less for what everybody types first. */
function measure(value: string): number {
  if (value.length < 3) return 0;
  const pool = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].reduce((sum, rule, index) => sum + (rule.test(value) ? ([26, 26, 10, 33][index] ?? 0) : 0), 0);
  const distinct = new Set(value).size;
  const bits = (distinct + (value.length - distinct) * 0.4) * Math.log2(pool) - (COMMON.test(value) ? 24 : 0);
  return Math.max(0, Math.min(DOORS, Math.floor(bits / 15)));
}

export interface DoorsBehindProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Name of the field. */
  label?: string;
  /** Scores a password from 0 to 5. Bring your own checker. */
  score?: (value: string) => number;
  /** Called with the password and its score on every change. */
  onValueChange?: (value: string, score: number) => void;
}

/** A password field over a vault. Each real gain in strength swings one more barred door shut behind the last, and deleting opens them again from the back. */
export function DoorsBehind({ label = 'New password', score = measure, onValueChange, className, ...props }: DoorsBehindProps) {
  const [value, setValue] = useState('');
  const [doors, setDoors] = useState({ now: 0, before: 0 });
  const slam = doors.now > doors.before;

  return (
    <>
      <Style name="doors-behind">{css}</Style>
      <div {...props} className={classes('sp sp-doors-behind', className)}>
        <label>
          {label}
          <input
            type="password"
            autoComplete="new-password"
            value={value}
            onChange={(event) => {
              const next = event.target.value;
              const count = Math.max(0, Math.min(DOORS, Math.round(score(next))));
              setValue(next);
              if (count !== doors.now) setDoors({ now: count, before: doors.now });
              onValueChange?.(next, count);
            }}
          />
        </label>
        <div className="sp-doors-behind-vault" aria-hidden="true">
          {/* The walls step back and get darker, and the strongbox stands at the far end. */}
          {Array.from({ length: DOORS + 1 }, (_, index) => (
            <svg key={index} className="sp-doors-behind-layer" viewBox="0 0 200 232" style={{ ...vars({ '--z': `${-index * DEPTH}px`, '--shade': `${index * 13}%` }), zIndex: 2 * (DOORS - index) + 1 }}>
              {index < DOORS ? (
                <>
                  <path className="sp-doors-behind-wall" fillRule="evenodd" d={`M-60-60H260V292H-60Z${ARCH}`} />
                  <path className="sp-doors-behind-stone" d="M13 226V102a87 87 0 0 1 174 0V226" />
                </>
              ) : (
                <>
                  <path className="sp-doors-behind-wall" d="M-60-60H260V292H-60Z" />
                  <path className="sp-doors-behind-box" d="M50 226V130q0-12 12-12h76q12 0 12 12v96Z" />
                  <circle className="sp-doors-behind-box" cx="100" cy="166" r="24" />
                  <path className="sp-doors-behind-box" d="M100 142v48M76 166h48" />
                </>
              )}
            </svg>
          ))}
          {Array.from({ length: DOORS }, (_, index) => {
            const left = index % 2 === 0;
            const delay = slam ? Math.max(0, index - doors.before) * 130 : Math.max(0, doors.before - 1 - index) * 80;
            return (
              <div
                key={index}
                className="sp-doors-behind-leaf"
                data-shut={index < doors.now || undefined}
                style={{
                  ...vars({ '--z': `${-index * DEPTH - 24}px`, '--hinge': left ? '11%' : '89%', '--open': left ? '96deg' : '-96deg', '--delay': `${delay}ms`, '--c': `color-mix(in oklab,light-dark(oklch(.25 .02 260),oklch(.73 .015 260)) ${100 - index * 15}%,var(--sp-soft))` }),
                  zIndex: 2 * (DOORS - index),
                }}
              >
                <svg viewBox="0 0 200 232">
                  <path className="sp-doors-behind-bar" d={left ? 'M52 226V42M100 226V24M148 226V42M22 108H178' : 'M76 226V28M124 226V28M22 188H178'} />
                  <path className="sp-doors-behind-frame" d={ARCH} />
                  <rect className="sp-doors-behind-lock" x={left ? 150 : 28} y="134" width="22" height="30" rx="5" />
                </svg>
              </div>
            );
          })}
        </div>
        <p className="sp-doors-behind-say" role="status">
          <strong>{value ? WORDS[doors.now] : 'The vault is open'}</strong>
          <span>
            {doors.now} of {DOORS} doors
          </span>
        </p>
      </div>
    </>
  );
}
