'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** A hull let go of its heel: past level, back again, a little less every time. */
const ROLL = `linear(${Array.from({ length: 61 }, (_, step) => {
  const t = step / 60;
  return step === 60 ? 1 : (1 - Math.exp(-3.6 * t) * Math.cos(2 * Math.PI * 2.6 * t)).toFixed(3);
}).join(',')})`;

/** Degrees of heel for one change. */
const HEEL = 3.2;

const css = `
.sp-righting-list{--s:1;position:relative;width:min(calc(100% - 20px),284px);padding-bottom:28px}
[dir=rtl] .sp-righting-list{--s:-1}
.sp-righting-list-hull{position:relative;padding:14px 16px 22px;border-radius:14px 14px 40px 40px;background:var(--sp-card);box-shadow:0 0 0 1px var(--sp-line);transform-origin:50% 62%;rotate:calc(var(--s)*var(--heel));transition:rotate var(--sp-loose)}
.sp-righting-list[data-righting] .sp-righting-list-hull{transition:rotate 2800ms ${ROLL}}
.sp-righting-list-head{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}
.sp-righting-list-head strong{display:block;font-size:16px}
.sp-righting-list-head span span{display:block;font-size:12px;color:var(--sp-quiet)}
.sp-righting-list-head button{min-height:38px;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press),background-color 160ms,color 160ms}
.sp-righting-list-head button:active{scale:.95}
.sp-righting-list-head button[aria-disabled=true]{background:var(--sp-soft);color:var(--sp-ink);cursor:default}
.sp-righting-list-row{display:flex;align-items:center;gap:10px;min-height:46px;border-top:1px solid var(--sp-line);font-size:14px}
.sp-righting-list-row span{flex:1}
.sp-righting-list-mark{width:8px;height:8px;border-radius:50%;background:var(--sp-tone);scale:0;transition:scale var(--sp-pop)}
.sp-righting-list-row[data-changed] .sp-righting-list-mark{scale:1}
.sp-righting-list input{appearance:none;position:relative;width:40px;height:24px;border-radius:12px;background:var(--sp-soft);border:1.500px solid var(--sp-edge);transition:background-color 160ms,border-color 160ms}
.sp-righting-list input::before{content:'';position:absolute;top:2.500px;inset-inline-start:2.500px;width:16px;height:16px;border-radius:50%;background:var(--sp-ink);transition:translate var(--sp-move),background-color 160ms}
.sp-righting-list input:checked{background:var(--sp-tone);border-color:var(--sp-tone)}
.sp-righting-list input:checked::before{translate:calc(var(--s)*16px) 0;background:var(--sp-on-tone)}
.sp-righting-list-sea{position:absolute;z-index:1;inset-inline:-6px;bottom:0;height:48px;overflow:clip;direction:ltr;pointer-events:none}
.sp-righting-list-sea svg{width:200%;height:100%;fill:light-dark(oklch(.72 .1 235/.5),oklch(.5 .09 240/.55));animation:sp-righting-list-swell 5200ms linear infinite}
@keyframes sp-righting-list-swell{to{translate:-50% 0}}
@media (prefers-reduced-motion:reduce){.sp-righting-list *,.sp-righting-list *::before{transition:none!important;animation:none!important}}
@media (forced-colors:active){.sp-righting-list-hull{border:1px solid CanvasText}.sp-righting-list input:checked{background:Highlight}.sp-righting-list input::before{background:CanvasText}}
`;

export interface RightingSetting {
  /** What the switch turns on. */
  label: string;
  /** How it is saved now. */
  saved: boolean;
  /** How it starts on screen, if someone has already changed it. */
  draft?: boolean;
}

export interface RightingListProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The heading of the card. */
  title: string;
  /** The switches. */
  settings: readonly RightingSetting[];
  /** Text of the button that saves. */
  action?: string;
  /** Called with every switch when saved. */
  onSave?: (values: boolean[]) => void;
}

/** A settings card that heels over further with every unsaved change, and rolls upright and rocks when you save. */
export function RightingList({ title, settings, action = 'Save', onSave, className, style, ...props }: RightingListProps) {
  const [saved, setSaved] = useState(() => settings.map((setting) => setting.saved));
  const [values, setValues] = useState(() => settings.map((setting) => setting.draft ?? setting.saved));
  const [righting, setRighting] = useState(false);
  const changes = values.filter((value, index) => value !== saved[index]).length;

  return (
    <>
      <Style name="righting-list">{css}</Style>
      <div {...props} className={classes('sp sp-righting-list', className)} style={style} data-righting={righting || undefined}>
        <div className="sp-righting-list-hull" style={{ ['--heel' as string]: `${changes * HEEL}deg` }}>
          <div className="sp-righting-list-head">
            <span role="status">
              <strong>{title}</strong>
              <span>{changes === 0 ? 'All saved' : changes === 1 ? '1 unsaved change' : `${changes} unsaved changes`}</span>
            </span>
            <button
              type="button"
              aria-disabled={changes === 0}
              onClick={() => {
                if (!changes) return;
                setRighting(true);
                setSaved(values);
                onSave?.(values);
              }}
            >
              {action}
            </button>
          </div>
          {settings.map((setting, index) => (
            <label key={setting.label} className="sp-righting-list-row" data-changed={values[index] !== saved[index] || undefined}>
              <span>{setting.label}</span>
              <i className="sp-righting-list-mark" aria-hidden="true" />
              <input
                type="checkbox"
                role="switch"
                checked={values[index] ?? false}
                onChange={() => {
                  setRighting(false);
                  setValues(values.map((value, at) => (at === index ? !value : value)));
                }}
              />
            </label>
          ))}
        </div>
        <div className="sp-righting-list-sea" aria-hidden="true">
          <svg viewBox="0 0 400 48" preserveAspectRatio="none">
            <path d="M0 18Q25 8 50 18T100 18T150 18T200 18T250 18T300 18T350 18T400 18V48H0Z" />
          </svg>
        </div>
      </div>
    </>
  );
}
