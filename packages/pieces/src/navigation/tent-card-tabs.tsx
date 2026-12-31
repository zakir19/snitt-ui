'use client';

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-tent-card-tabs{display:grid;gap:14px;width:min(100%,460px)}
.sp-tent-card-tabs-table{display:flex;gap:10px;padding:26px 10px 12px;perspective:420px;perspective-origin:50% -40%;border-bottom:2px solid var(--sp-ink)}
.sp-tent-card-tabs-tab{position:relative;flex:1 1 0;min-width:0;height:46px;font-weight:650;font-size:15px;transform-style:preserve-3d;border-radius:4px}
.sp-tent-card-tabs-front,.sp-tent-card-tabs-back{position:absolute;inset:0;display:grid;place-items:center;border-radius:4px;transform-origin:50% 100%;transition:transform var(--sp-loose),background-color 160ms}
.sp-tent-card-tabs-front{padding-inline:4px;background:var(--sp-soft);color:var(--sp-ink);transform:rotateX(64deg);overflow:hidden;white-space:nowrap}
.sp-tent-card-tabs-back{background:color-mix(in oklab,var(--sp-ink) 34%,var(--sp-soft));transform:translateZ(-20px) rotateX(70deg)}
.sp-tent-card-tabs-tab:hover .sp-tent-card-tabs-front{transform:rotateX(52deg)}
.sp-tent-card-tabs-tab[aria-selected=true] .sp-tent-card-tabs-front{background:var(--sp-card);box-shadow:inset 0 0 0 1.5px var(--sp-ink);transform:rotateX(14deg)}
.sp-tent-card-tabs-tab[aria-selected=true] .sp-tent-card-tabs-back{transform:translateZ(-24px) rotateX(-22deg)}
.sp-tent-card-tabs-panel{padding:0 4px;min-height:3em}
@media (prefers-reduced-motion:reduce){.sp-tent-card-tabs-front,.sp-tent-card-tabs-back{transition:none}}
@media (forced-colors:active){.sp-tent-card-tabs-front{border:1px solid}.sp-tent-card-tabs-tab[aria-selected=true] .sp-tent-card-tabs-front{background:Highlight;color:HighlightText}}
`;

export interface TentCardTabsProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** The tabs, each with what belongs to it. */
  tabs: readonly { name: string; content: ReactNode }[];
  /** What the tabs choose between, for screen readers. */
  label: string;
  /** The tab that stands at first, counted from 0. */
  defaultTab?: number;
  /** Called with the tab somebody chose. */
  onTabChange?: (tab: number) => void;
}

/** Tabs like the place cards on a laid table. They lie almost flat, and the chosen one stands up with its shaded back behind it while the last one tips over. */
export function TentCardTabs({ tabs, label, defaultTab = 0, onTabChange, className, ...props }: TentCardTabsProps) {
  const [chosen, setChosen] = useState(defaultTab);
  const table = useRef<HTMLDivElement>(null);
  const id = useId();
  const choose = (next: number): void => {
    setChosen(next);
    onTabChange?.(next);
  };
  const keys = (event: KeyboardEvent<HTMLElement>): void => {
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const back = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    const next = { [forward]: chosen + 1, [back]: chosen - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const at = (next + tabs.length) % tabs.length;
    choose(at);
    table.current?.querySelectorAll<HTMLElement>('[role=tab]')[at]?.focus();
  };
  return (
    <>
      <Style name="tent-card-tabs">{css}</Style>
      <div {...props} className={classes('sp sp-tent-card-tabs', className)}>
        <div ref={table} className="sp-tent-card-tabs-table" role="tablist" aria-label={label} onKeyDown={keys}>
          {tabs.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`${id}${index}`}
              aria-controls={`${id}panel`}
              aria-selected={index === chosen}
              tabIndex={index === chosen ? 0 : -1}
              className="sp-tent-card-tabs-tab"
              onClick={() => choose(index)}
            >
              <span className="sp-tent-card-tabs-back" />
              <span className="sp-tent-card-tabs-front">{name}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`${id}panel`} aria-labelledby={`${id}${chosen}`} tabIndex={0} className="sp-tent-card-tabs-panel">
          {tabs[chosen]?.content}
        </div>
      </div>
    </>
  );
}
