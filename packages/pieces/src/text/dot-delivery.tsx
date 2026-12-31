import type { ComponentProps } from 'react';
import { letters, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-dot-delivery{display:block;text-align:center;line-height:1.5}
.sp-dot-delivery-cell{position:relative;display:inline-block;height:1.5em;vertical-align:top}
.sp-dot-delivery-glyph{display:block;animation:sp-dot-delivery-give 260ms var(--sp-out) calc(var(--i)*var(--hop) + var(--hop)*.5) backwards}
.sp-dot-delivery-track{position:absolute;inset:0;pointer-events:none;opacity:0;animation:sp-dot-delivery-on var(--hop) calc(var(--i)*var(--hop)),sp-dot-delivery-along var(--hop) linear calc(var(--i)*var(--hop)) both}
.sp-dot-delivery-ball,.sp-dot-delivery-dot,.sp-dot-delivery-stop{position:absolute;width:.18em;height:.18em;margin:-.09em;border-radius:50%;background:var(--sp-tone)}
.sp-dot-delivery-ball{z-index:1;width:.27em;height:.27em;margin:-.135em;inset-inline-start:0;top:-.08em;animation:sp-dot-delivery-hop var(--hop) calc(var(--i)*var(--hop)) both}
.sp-dot-delivery-dot{inset-inline-start:50%;top:var(--at);animation:sp-dot-delivery-wait 1ms calc(var(--i)*var(--hop) + var(--hop)*.5) backwards,sp-dot-delivery-squash 300ms var(--sp-out) calc(var(--i)*var(--hop) + var(--hop)*.5)}
.sp-dot-delivery-end{width:.3em}
.sp-dot-delivery-stop{inset-inline-start:.15em;top:.96em;animation:sp-dot-delivery-wait 1ms calc(var(--i)*var(--hop)) backwards,sp-dot-delivery-land 560ms calc(var(--i)*var(--hop)) both}
@keyframes sp-dot-delivery-on{from,to{opacity:1}}
@keyframes sp-dot-delivery-along{to{translate:100% 0}}
@keyframes sp-dot-delivery-along-rtl{to{translate:-100% 0}}
@keyframes sp-dot-delivery-hop{0%{translate:0 0;animation-timing-function:cubic-bezier(.33,0,.67,.33)}50%{translate:0 calc(var(--at) + .08em);animation-timing-function:cubic-bezier(.33,.67,.67,1)}100%{translate:0 0}}
@keyframes sp-dot-delivery-give{40%{translate:0 .07em}}
@keyframes sp-dot-delivery-squash{0%{scale:1.7 .5}45%{scale:.85 1.15}}
@keyframes sp-dot-delivery-land{from{translate:-.15em -1em;animation-timing-function:cubic-bezier(.33,0,.67,.33)}45%{translate:0 0;animation-timing-function:cubic-bezier(.33,.67,.67,1)}65%{translate:0 -.3em;animation-timing-function:cubic-bezier(.33,0,.67,.33)}82%{translate:0 0;animation-timing-function:cubic-bezier(.33,.67,.67,1)}91%{translate:0 -.07em}}
@keyframes sp-dot-delivery-wait{from,to{opacity:0}}
.sp-dot-delivery-track:dir(rtl){animation-name:sp-dot-delivery-on,sp-dot-delivery-along-rtl}
.sp-dot-delivery-stop:dir(rtl){translate:0}
@media (prefers-reduced-motion:reduce){.sp-dot-delivery-glyph,.sp-dot-delivery-dot,.sp-dot-delivery-stop{animation:none}.sp-dot-delivery-track{display:none}}
@media (forced-colors:active){.sp-dot-delivery-ball,.sp-dot-delivery-dot,.sp-dot-delivery-stop{forced-color-adjust:none;background:CanvasText}}
`;

const DOTLESS: Record<string, string> = { i: 'ı', j: 'ȷ' };
const TALL = /[A-ZÅÄÖ0-9bdfhklt'"!?]/;

/** Where the ball's middle is when it touches this letter, in em from the top of the line. */
function touch(char: string): string {
  if (char in DOTLESS) return '.37em';
  if (char === ' ') return '.12em';
  return TALL.test(char) ? '.22em' : '.43em';
}

export interface DotDeliveryProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The sentence. The ball brings the dot of every i and j, and ends as the full stop. */
  children: string;
  /** Time for one letter, in milliseconds. */
  hop?: number;
}

/** Every i and j arrives without its dot. A ball hops along the letters, leaves one on each, and comes to rest as the full stop. */
export function DotDelivery({ children, hop = 160, className, style, ...props }: DotDeliveryProps) {
  const words = children.replace(/\.\s*$/, '').split(/\s+/);
  let index = 0;
  const cell = (char: string, key: number) => {
    const at = vars({ '--i': index++, '--at': touch(char) });
    return (
      <span key={key} className="sp-dot-delivery-cell" style={char === ' ' ? { ...at, width: '.26em' } : at}>
        {char !== ' ' && <span className="sp-dot-delivery-glyph">{DOTLESS[char] ?? char}</span>}
        {char in DOTLESS && <span className="sp-dot-delivery-dot" />}
        <span className="sp-dot-delivery-track">
          <span className="sp-dot-delivery-ball" />
        </span>
      </span>
    );
  };

  return (
    <>
      <Style name="dot-delivery">{css}</Style>
      <span dir="auto" {...props} className={classes('sp sp-dot-delivery', className)} style={{ ...vars({ '--hop': `${hop}ms` }), ...style }}>
        <span className="sp-sr">{children}</span>
        <span aria-hidden="true">
          {words.map((word, at) => (
            <span key={at}>
              <span className="sp-word">
                {letters(word).map((char, place) => cell(char, place))}
                {at < words.length - 1 ? (
                  cell(' ', -1)
                ) : (
                  <span className="sp-dot-delivery-cell sp-dot-delivery-end" style={vars({ '--i': index })}>
                    <span className="sp-dot-delivery-stop" />
                  </span>
                )}
              </span>
              <wbr />
            </span>
          ))}
        </span>
      </span>
    </>
  );
}
