'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { letters, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-hung-label-rail{display:flex;flex-direction:column;gap:4px;width:208px;padding:10px;border-radius:16px;background:var(--sp-card);font-size:15px;font-weight:550;transition:width var(--sp-settle)}
.sp-hung-label-rail[data-narrow]{width:64px}
.sp-hung-label-rail ul{display:grid;gap:4px}
.sp-hung-label-rail button{overflow:clip}
.sp-hung-label-rail a,.sp-hung-label-rail button{position:relative;display:block;width:100%;height:44px;border-radius:10px;color:var(--sp-ink);text-decoration:none;text-align:start;transition:height var(--sp-settle),background-color 120ms}
.sp-hung-label-rail :is(a,button):hover{background:var(--sp-soft)}
.sp-hung-label-rail a[aria-current]{background:var(--sp-ink);color:var(--sp-paper)}
.sp-hung-label-rail[data-narrow] a{height:calc(48px + var(--n)*.56em)}
.sp-hung-label-rail svg{position:absolute;inset-inline-start:12px;top:12px;width:20px;height:20px}
.sp-hung-label-rail-label{position:absolute;inset-inline-start:46px;top:22px;line-height:20px;margin-top:-10px;white-space:nowrap;transform-origin:0 50%;transition:rotate 260ms var(--sp-out),translate var(--sp-settle);transition-delay:calc(var(--i)*18ms)}
[dir=rtl] .sp-hung-label-rail-label{transform-origin:100% 50%}
.sp-hung-label-rail[data-narrow] .sp-hung-label-rail-label{rotate:90deg;translate:-24px 20px;transition:rotate 1250ms linear(0,.19 6%,.62 12%,1.04 18%,1.2 23%,1.13 28%,.95 34%,.88 39%,.93 45%,1.03 51%,1.06 56%,1.02 62%,.975 69%,.99 77%,1.01 85%,1),translate var(--sp-move);transition-delay:calc(var(--i)*45ms)}
[dir=rtl] .sp-hung-label-rail[data-narrow] .sp-hung-label-rail-label{rotate:-90deg;translate:24px 20px}
.sp-hung-label-rail-label::before{content:'';position:absolute;inset-inline-start:-7px;top:8px;width:4px;height:4px;border-radius:50%;background:currentColor;scale:0;transition:scale 120ms}
.sp-hung-label-rail[data-narrow] .sp-hung-label-rail-label::before{scale:1}
.sp-hung-label-rail button svg{transition:rotate var(--sp-move)}
.sp-hung-label-rail[data-narrow] button svg{rotate:180deg}
.sp-hung-label-rail button>span{position:absolute;inset-inline-start:46px;top:12px;line-height:20px;white-space:nowrap;clip-path:inset(0);transition:clip-path 160ms var(--sp-out)}
.sp-hung-label-rail[data-narrow] button>span{clip-path:inset(0 100% 0 0)}
@media (prefers-reduced-motion:reduce){.sp-hung-label-rail,.sp-hung-label-rail :is(a,button,svg,span){transition:none!important}}
@media (forced-colors:active){.sp-hung-label-rail{border:1px solid}.sp-hung-label-rail a[aria-current]{background:Highlight;color:HighlightText}}
`;

export interface RailItem {
  label: string;
  href: string;
  /** A picture of 20 by 20 pixels, in `currentColor`. */
  icon: ReactNode;
  current?: boolean;
}

export interface HungLabelRailProps extends ComponentProps<'nav'> {
  /** Where it leads to, each with a picture. */
  items: readonly RailItem[];
  /** Whether it starts narrow. */
  defaultNarrow?: boolean;
  /** Called when somebody makes it narrow or wide. */
  onNarrowChange?: (narrow: boolean) => void;
  /** What the button at the top says. */
  labels?: { narrow: string; wide: string };
}

/** A sidebar without room for its labels lets each one swing down on a pin, where it hangs under its icon and can still be read. */
export function HungLabelRail({ items, defaultNarrow = false, onNarrowChange, labels = { narrow: 'Make it narrow', wide: 'Make it wide' }, className, ...props }: HungLabelRailProps) {
  const [narrow, setNarrow] = useState(defaultNarrow);
  return (
    <>
      <Style name="hung-label-rail">{css}</Style>
      <nav {...props} data-narrow={narrow || undefined} className={classes('sp sp-hung-label-rail', className)}>
        <button
          type="button"
          onClick={() => {
            setNarrow(!narrow);
            onNarrowChange?.(!narrow);
          }}
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16.5 4v12M12.5 10H3M6.5 6 2.8 10l3.7 4" />
          </svg>
          <span>{narrow ? labels.wide : labels.narrow}</span>
        </button>
        <ul>
          {items.map(({ label, href, icon, current }, index) => (
            <li key={href}>
              <a href={href} aria-current={current ? 'page' : undefined} style={vars({ '--n': letters(label).length, '--i': index })}>
                {icon}
                <span className="sp-hung-label-rail-label">{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
