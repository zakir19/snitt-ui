'use client';

import { useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-paper-roll';
// Half the thickness of a full roll and of the bare cardboard core, in pixels.
const [FULL, CORE] = [34, 11];

// lint-ok: physical - the roll shows its end on one side, like the thing
const css = `
${me}{--paper:light-dark(#fff,#e9e6df);--shade:light-dark(#dcdee4,#bdb9b0);--pen:light-dark(var(--sp-ink),#1b1c20);--rule:light-dark(var(--sp-line),#ccc8be);display:grid;width:288px}
${me}>label{font-weight:600;margin-block-end:6px}
${me}-holder{position:relative;z-index:1;height:${FULL * 2}px;direction:ltr}
${me}-rod{position:absolute;left:0;right:0;top:${FULL - 3}px;height:6px;border-radius:3px;background:var(--sp-ink)}
${me}-roll{position:absolute;left:14px;width:236px;border-start-start-radius:4px;border-end-start-radius:4px;top:calc(${FULL}px - var(--r));height:calc(var(--r)*2);border-block:1.5px solid var(--sp-edge);background:linear-gradient(var(--shade),var(--paper) 30%,var(--paper) 46%,var(--shade));transition:top var(--sp-move),height var(--sp-move)}
${me}-end{position:absolute;left:250px;top:calc(${FULL}px - var(--r));width:calc(var(--r)*1.4);height:calc(var(--r)*2);translate:-50% 0;overflow:visible;transition:top var(--sp-move),height var(--sp-move),width var(--sp-move)}
${me}-sheet{position:relative;margin-inline:14px 38px;margin-block-start:calc(var(--r) - ${FULL}px - 4px);padding:10px 14px 18px;background:var(--paper);color:var(--pen);border-inline:1.5px solid var(--sp-edge);transition:margin var(--sp-move)}
${me}-sheet:has(textarea:focus-visible){outline:2px solid var(--sp-ring);outline-offset:9px;border-radius:2px}
${me}-sheet::after{content:'';position:absolute;left:-1.5px;right:-1.5px;top:100%;height:7px;background:var(--paper);clip-path:polygon(0 0,100% 0,100% 30%,95% 100%,90% 30%,85% 100%,80% 30%,75% 100%,70% 30%,65% 100%,60% 30%,55% 100%,50% 30%,45% 100%,40% 30%,35% 100%,30% 30%,25% 100%,20% 30%,15% 100%,10% 30%,5% 100%,0 30%)}
${me}-sheet textarea{display:block;width:100%;height:56px;resize:none;overflow:hidden;line-height:28px;color:inherit;caret-color:var(--pen);outline:none;background:repeating-linear-gradient(transparent 0 27px,var(--rule) 27px 28px);transition:height var(--sp-settle)}
${me}-sheet textarea:focus-visible{outline:none}
${me}-warn{position:absolute;inset-block:0;inset-inline-start:3px;width:5px;background:repeating-linear-gradient(var(--sp-bad) 0 10px,transparent 10px 16px);opacity:0;transition:opacity 200ms}
${me}-mark{position:absolute;inset-block:0;left:18px;width:7px;background:var(--sp-bad);opacity:0;transition:opacity 200ms}
${me}[data-low] :is(${me}-warn,${me}-mark){opacity:1}
${me}-left{margin-block-start:14px;font-size:14px;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
${me}[data-low] ${me}-left{color:var(--sp-bad-ink);font-weight:600}
@media (prefers-reduced-motion:reduce){${me}-roll,${me}-end,${me}-sheet,${me}-sheet textarea,${me}-warn,${me}-mark{transition:none}}
@media (forced-colors:active){${me}-sheet:has(textarea:focus-visible){outline-color:Highlight}${me}-rod{background:CanvasText}${me}-roll{border:1.5px solid CanvasText}${me}-warn,${me}-mark{background:CanvasText}}
`;

function spiral(radius: number): string {
  const turns = Math.max(0, (radius - CORE) / 3.6);
  const steps = Math.round(turns * 20);
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const angle = (step / 20) * Math.PI * 2;
    const out = CORE + (step / 20) * 3.6;
    return `${(Math.cos(angle) * out).toFixed(1)} ${(Math.sin(angle) * out).toFixed(1)}`;
  });
  return `M${points.join('L')}`;
}

export interface PaperRollProps extends Omit<ComponentProps<'textarea'>, 'children'> {
  /** Name of the field. */
  label: string;
  /** How many characters are on the roll. */
  maxLength?: number;
  /** The line under the paper. `{count}` is what is left. */
  labels?: { left: string; one: string; none: string };
}

/**
 * A message box fed from a roll of paper. The paper comes out as you write new
 * lines, and the roll gets thinner with every character until only core is left.
 */
export function PaperRoll({ label, maxLength = 140, labels = { left: '{count} characters left', one: '1 character left', none: 'The roll is used up' }, className, defaultValue = '', value, onChange, onKeyDown, onFocus, ...props }: PaperRollProps) {
  const [own, setOwn] = useState(String(defaultValue));
  const text = value === undefined ? own : String(value);
  const left = Math.max(0, maxLength - text.length);
  // Paper is wound by area, so the thickness goes with the square root of what is left.
  const radius = Math.sqrt(CORE ** 2 + (left / maxLength) * (FULL ** 2 - CORE ** 2));
  const area = useRef<HTMLTextAreaElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const box = area.current;
    if (!box) return;
    const from = box.style.height;
    box.style.transition = 'none';
    box.style.height = '56px';
    const to = `${Math.max(56, box.scrollHeight)}px`;
    box.style.height = from || to;
    void box.offsetHeight;
    box.style.transition = '';
    box.style.height = to;
  }, [text]);

  return (
    <>
      <Style name="paper-roll">{css}</Style>
      <div data-low={left <= maxLength * 0.2 || undefined} className={classes('sp sp-paper-roll', className)} style={vars({ '--r': `${radius.toFixed(1)}px` })}>
        <label htmlFor={id}>{label}</label>
        <div ref={holder} className="sp-paper-roll-holder" aria-hidden="true">
          <span className="sp-paper-roll-rod" />
          <span className="sp-paper-roll-roll">
            <span className="sp-paper-roll-mark" />
          </span>
          <svg className="sp-paper-roll-end" viewBox={`${-radius} ${-radius} ${radius * 2} ${radius * 2}`} preserveAspectRatio="none" fill="none">
            <circle r={radius} style={{ fill: 'var(--paper)' }} />
            {/* Each winding is a line on the end, so fewer lines is less paper. */}
            <path d={spiral(radius)} transform={`rotate(${text.length * 23})`} stroke="#8d8b85" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            <circle r={radius} stroke="var(--sp-ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <circle r={CORE - 4} fill="var(--sp-ink)" stroke="var(--sp-edge)" strokeWidth="3" />
          </svg>
        </div>
        <div className="sp-paper-roll-sheet">
          <span className="sp-paper-roll-warn" aria-hidden="true" />
          <textarea
            {...props}
            ref={area}
            id={id}
            rows={2}
            maxLength={maxLength}
            value={text}
            aria-describedby={`${id}left`}
            // A draft that was already there is continued at its end, not in front of it.
            onFocus={(event) => {
              const box = event.currentTarget;
              if (!box.selectionEnd) box.setSelectionRange(box.value.length, box.value.length);
              onFocus?.(event);
            }}
            onChange={(event) => {
              setOwn(event.target.value);
              onChange?.(event);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              // Nothing left to pull: the roll jerks on its rod.
              if (!left && event.key.length === 1 && !event.ctrlKey && !event.metaKey) animate(holder.current, { translate: ['0 0', '0 5px', '0 0'] }, { spring: 'loose' });
            }}
          />
        </div>
        <div id={`${id}left`} className="sp-paper-roll-left" role="status">
          {(left === 0 ? labels.none : left === 1 ? labels.one : labels.left).replace('{count}', String(left))}
        </div>
      </div>
    </>
  );
}
