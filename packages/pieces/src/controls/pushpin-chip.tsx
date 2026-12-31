import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-pushpin-chip';
const on = `${me} input:checked~`;

// lint-ok: physical - the right to left case mirrors the point the chip hangs from
const css = `
${me}{position:relative;display:inline-block;min-height:44px}
${me} input{position:absolute;z-index:3;inset:0;width:100%;height:100%;opacity:0}
${me}-card{display:flex;align-items:center;height:44px;padding-inline:36px 18px;border:1.5px solid var(--sp-edge);border-radius:8px;background:var(--sp-card);font-weight:500;white-space:nowrap;transform-origin:18px 50%;transition:rotate var(--sp-move),translate var(--sp-move),box-shadow 200ms,border-color 160ms}
[dir=rtl] ${me}-card{transform-origin:calc(100% - 18px) 50%}
/* Unpinned, the word stands in the middle. It steps aside as the pin arrives. */
${me}-text{translate:-9px 0;transition:translate var(--sp-move)}
[dir=rtl] ${me}-text{translate:9px 0}
${on}${me}-card ${me}-text{translate:0 0}
${me}-pin{position:absolute;z-index:2;inset-inline-start:8px;top:12px;width:20px;height:20px;pointer-events:none;opacity:0;translate:10px -24px;scale:1.5;transition:translate 200ms cubic-bezier(.3,0,.2,1),scale 200ms,opacity 120ms 80ms}
[dir=rtl] ${me}-pin{translate:-10px -24px}
${me}-pin::before{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 36% 32%,rgb(255 255 255/.7) 0 2.500px,transparent 3.500px),radial-gradient(circle,var(--sp-tone) 0 5px,transparent 5.500px),var(--sp-tone);box-shadow:inset 0 0 0 4px rgb(0 0 0/.18)}
${on}${me}-card{border-color:var(--sp-ink);rotate:var(--hang,-7deg);translate:0 2px;box-shadow:0 8px 14px -8px rgb(0 0 0/.45);transition:rotate 900ms 130ms linear(0,.5 8%,1.5 18%,1.64 23%,1.3 30%,.8 40%,.7 45%,.9 53%,1.16 63%,1.08 70%,.94 79%,1.03 90%,1),translate 300ms 130ms,box-shadow 200ms 130ms;animation:sp-pushpin-chip-give 240ms 110ms ease-out}
[dir=rtl] ${on}${me}-card{rotate:calc(var(--hang,-7deg) * -1)}
${on}${me}-pin,[dir=rtl] ${on}${me}-pin{opacity:1;translate:0 0;scale:1;box-shadow:none;transition:translate 140ms cubic-bezier(.55,0,1,.6),scale 140ms cubic-bezier(.55,0,1,.6),opacity 60ms;animation:sp-pushpin-chip-drive 260ms 140ms ease-out}
${me}-pin{border-radius:50%;box-shadow:12px 16px 6px -4px rgb(0 0 0/.18)}
${on}${me}-pin{box-shadow:2px 3px 3px rgb(0 0 0/.3)}
${me} input:active~${me}-card{scale:.97}
${me} input:focus-visible~${me}-card{outline:2px solid var(--sp-ring);outline-offset:3px}
@keyframes sp-pushpin-chip-give{40%{scale:1.04 .88}}
@keyframes sp-pushpin-chip-drive{35%{scale:1.25 .8}70%{scale:.94 1.06}}
@media (prefers-reduced-motion:reduce){${me}-text{transition:none}${me}-card,${me}-pin,[dir=rtl] ${me}-pin,${on}${me}-card,${on}${me}-pin{transition:opacity 150ms,border-color 150ms;animation:none;translate:0 0;scale:1}}
@media (forced-colors:active){${on}${me}-card{border:3px solid Highlight}${me}-pin::before{background:Highlight;forced-color-adjust:none}}
`;

export interface PushpinChipProps extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  /** The filter or tag it stands for. */
  children: ReactNode;
  /** How far the pinned chip hangs crooked, in degrees. */
  tilt?: number;
}

/**
 * A chip you pin to the board. A pin drives in, the chip swings crooked on that
 * one point, and pulling the pin lets it square up again.
 */
export function PushpinChip({ children, tilt = -7, className, style, ...props }: PushpinChipProps) {
  return (
    <>
      <Style name="pushpin-chip">{css}</Style>
      <label className={classes('sp sp-pushpin-chip', className)} style={{ ...style, ...({ '--hang': `${tilt}deg` } as object) }}>
        <input {...props} type="checkbox" />
        <span className="sp-pushpin-chip-card">
          <span className="sp-pushpin-chip-text">{children}</span>
        </span>
        <span className="sp-pushpin-chip-pin" aria-hidden="true" />
      </label>
    </>
  );
}
