import type { ComponentProps } from 'react';
import { Split, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-noon-shadow{--base:.84em;--ground:light-dark(var(--sp-card),color-mix(in oklab,var(--sp-ink) 12%,var(--sp-card)));--shade:light-dark(color-mix(in oklab,var(--sp-ink) 17%,var(--sp-card)),color-mix(in oklab,#000 72%,var(--sp-card)));position:relative;display:block;overflow:clip;padding:1.5em .3em .9em;border-radius:14px;background:var(--ground);text-align:center;line-height:1.35}
.sp-noon-shadow-arm{rotate:24deg;position:absolute;inset-inline-start:calc(50% - 1px);bottom:.9em;width:2px;height:calc(100% - 1.25em);transform-origin:50% 100%;animation:sp-noon-shadow-climb var(--time) var(--ease) both}
.sp-noon-shadow-sun{position:absolute;top:0;inset-inline-start:calc(50% - .17em);width:.34em;height:.34em;border-radius:50%;background:var(--sp-tone)}
.sp-noon-shadow-cell{position:relative;display:inline-block;line-height:1;vertical-align:top}
.sp-noon-shadow-glyph,.sp-noon-shadow-shade{display:block;transform-origin:50% var(--base)}
.sp-noon-shadow-glyph{position:relative;z-index:1;animation:sp-noon-shadow-stand var(--sp-pop) calc(var(--time)*.22 + var(--i)*75ms) both}
.sp-noon-shadow-shade{position:absolute;inset:0;color:var(--shade);transform:skewX(-55deg) scaleY(-.46);animation:sp-noon-shadow-swing var(--time) var(--ease) both}
@keyframes sp-noon-shadow-climb{from{rotate:-82deg}to{rotate:24deg}}
@keyframes sp-noon-shadow-swing{from{transform:skewX(52deg) scaleY(-1.5)}40%{transform:skewX(42deg) scaleY(-1.05)}to{transform:skewX(-55deg) scaleY(-.46)}}
@keyframes sp-noon-shadow-stand{from{scale:1 .15;opacity:0;color:var(--shade)}30%{opacity:1}}
@media (prefers-reduced-motion:reduce){.sp-noon-shadow-arm,.sp-noon-shadow-glyph,.sp-noon-shadow-shade{animation:none}}
@media (forced-colors:active){.sp-noon-shadow-shade,.sp-noon-shadow-arm{display:none}.sp-noon-shadow-glyph{animation:none}}
`;

export interface NoonShadowProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One short word reads best. */
  children: string;
  /** How long the sun takes from the horizon to noon, in milliseconds. */
  duration?: number;
}

/** Long shadows lie on the ground first. As the sun climbs they swing and shorten, and the letters stand up out of them. */
export function NoonShadow({ children, duration = 2600, className, style, ...props }: NoonShadowProps) {
  return (
    <>
      <Style name="noon-shadow">{css}</Style>
      <span dir="auto" {...props} className={classes('sp sp-noon-shadow', className)} style={{ ...vars({ '--time': `${duration}ms`, '--ease': 'cubic-bezier(.45,0,.25,1)' }), ...style }}>
        <span className="sp-noon-shadow-arm" aria-hidden="true">
          <span className="sp-noon-shadow-sun" />
        </span>
        <Split
          render={({ text, index }) => (
            <span className="sp-letter sp-noon-shadow-cell" style={vars({ '--i': index })}>
              <span className="sp-noon-shadow-shade">{text}</span>
              <span className="sp-noon-shadow-glyph">{text}</span>
            </span>
          )}
        >
          {children}
        </Split>
      </span>
    </>
  );
}
