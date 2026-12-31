'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { toRgb } from '../kit/color.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-contrast-meter{display:grid;gap:12px;width:min(100%,460px)}
.sp-contrast-meter-page{position:relative;border-radius:14px;overflow:clip;cursor:crosshair}
.sp-contrast-meter-page [data-lit]{outline:2.5px solid var(--sp-tone);outline-offset:3px;border-radius:3px;box-shadow:0 0 0 3px #fff}
.sp-contrast-meter-page [data-lit=low]{outline-color:var(--sp-bad);outline-style:dashed}
.sp-contrast-meter-box{display:grid;grid-template-columns:clamp(112px,40%,150px) 1fr;align-items:center;gap:14px;min-height:112px;padding:12px 16px;border-radius:14px;background:var(--sp-card)}
.sp-contrast-meter-dial{width:100%;overflow:visible}
.sp-contrast-meter-scale{fill:none;stroke:var(--sp-edge);stroke-width:1.5}
.sp-contrast-meter-low{fill:none;stroke:var(--sp-bad);stroke-width:5}
.sp-contrast-meter-dial text{fill:var(--sp-quiet);font-size:9.5px;text-anchor:middle}
.sp-contrast-meter-needle{stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round;transform-box:view-box;transform-origin:75px 74px;rotate:var(--turn);transition:rotate 620ms linear(0,.16 6%,.62 15%,1.02 24%,1.13 31%,1.08 39%,.97 49%,.95 56%,.99 67%,1.02 78%,1)}
.sp-contrast-meter-pin{fill:var(--sp-ink)}
.sp-contrast-meter-say{display:grid;grid-template-columns:minmax(0,1fr);line-height:1.3}
.sp-contrast-meter-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-contrast-meter-say strong{font-size:27px;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.sp-contrast-meter-say span{font-size:14px}
.sp-contrast-meter [data-verdict=low]{color:var(--sp-bad-ink);font-weight:650}
.sp-contrast-meter [data-verdict=fine]{color:var(--sp-good-ink);font-weight:650}
@media (prefers-reduced-motion:reduce){.sp-contrast-meter-needle{transition:none}}
@media (forced-colors:active){.sp-contrast-meter-box{border:1px solid}}
`;

export interface ContrastMeterProps extends ComponentProps<'div'> {
  /** The design to measure. Anything with text in it. */
  children: ReactNode;
  /** The ratio text needs. Large text needs 3. */
  needs?: number;
  /** The words on the meter. `{needs}` is filled in. */
  labels?: { idle: string; fine: string; low: string; page: string };
}

interface Reading {
  ratio: number;
  text: string;
  isFine: boolean;
}

/** How bright a colour is to the eye, as the guidelines for contrast work it out. */
const brightness = ([red, green, blue]: readonly number[]): number => {
  const [r = 0, g = 0, b = 0] = [red, green, blue].map((value = 0) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const isClear = (color: string): boolean => color === 'transparent' || /,\s*0\)$|\/\s*0\)$/.test(color);

/** The colour behind an element: the nearest one that is painted. */
function surfaceOf(element: Element): string {
  for (let at: Element | null = element; at; at = at.parentElement) {
    const { backgroundColor } = getComputedStyle(at);
    if (!isClear(backgroundColor)) return backgroundColor;
  }
  return '#fff';
}

/** The needle of a light meter: 1 at the left, 21 at the right, in steps the eye finds even. */
const turnOf = (ratio: number): number => -58 + (Math.log(Math.max(1, ratio)) / Math.log(21)) * 116;
const mark = (ratio: number, radius: number): string => {
  const angle = ((turnOf(ratio) - 90) * Math.PI) / 180;
  return `${(75 + Math.cos(angle) * radius).toFixed(1)} ${(74 + Math.sin(angle) * radius).toFixed(1)}`;
};

/** A light meter for a design. Move over it and the needle swings to the contrast of the text under your hand, against whatever lies behind it. */
export function ContrastMeter({ children, needs = 4.5, labels = { idle: 'Point at some text.', fine: 'Easy to read', low: 'Too weak, needs {needs}', page: 'Design to measure. Arrow keys go from text to text.' }, className, ...props }: ContrastMeterProps) {
  const page = useRef<HTMLDivElement>(null);
  const lit = useRef<Element | null>(null);
  const [reading, setReading] = useState<Reading>();

  const measure = (element: Element | null): void => {
    if (element === lit.current) return;
    lit.current?.removeAttribute('data-lit');
    lit.current = element;
    if (!element) return setReading(undefined);
    const [text, behind] = [brightness(toRgb(getComputedStyle(element).color)), brightness(toRgb(surfaceOf(element)))];
    const ratio = (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05);
    element.setAttribute('data-lit', ratio < needs ? 'low' : 'fine');
    setReading({ ratio, text: element.textContent?.trim().slice(0, 40) ?? '', isFine: ratio >= needs });
  };
  /** Elements that hold words themselves, not only others that do. */
  const texts = (): Element[] => [...(page.current?.querySelectorAll('*') ?? [])].filter((element) => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()));
  const point = (event: PointerEvent): void => {
    const all = texts();
    let element: Element | null = event.target as Element;
    while (element && element !== page.current && !all.includes(element)) element = element.parentElement;
    if (element && element !== page.current) measure(element);
  };
  const walk = (event: KeyboardEvent): void => {
    const by = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    const all = texts();
    measure(all[(all.indexOf(lit.current!) + by + all.length) % all.length] ?? null);
  };

  const verdict = reading ? (reading.isFine ? labels.fine : labels.low.replace('{needs}', String(needs))) : labels.idle;
  return (
    <>
      <Style name="contrast-meter">{css}</Style>
      <div {...props} className={classes('sp sp-contrast-meter', className)}>
        <div ref={page} className="sp-contrast-meter-page" role="group" tabIndex={0} aria-label={labels.page} onPointerMove={point} onPointerDown={point} onKeyDown={walk}>
          {children}
        </div>
        <div className="sp-contrast-meter-box">
          <svg className="sp-contrast-meter-dial" viewBox="0 0 150 84" aria-hidden="true">
            <path className="sp-contrast-meter-low" d={`M${mark(1, 54)}A54 54 0 0 1 ${mark(needs, 54)}`} />
            <path className="sp-contrast-meter-scale" d={`M${mark(1, 58)}A58 58 0 0 1 ${mark(21, 58)}`} />
            {[1, 3, 4.5, 7, 12, 21].map((ratio) => {
              const [x, y] = mark(ratio, 68).split(' ');
              return (
                <g key={ratio}>
                  <path className="sp-contrast-meter-scale" d={`M${mark(ratio, 51)}L${mark(ratio, 58)}`} />
                  <text x={x} y={Number(y) + 3}>
                    {ratio}
                  </text>
                </g>
              );
            })}
            <path className="sp-contrast-meter-needle" d="M75 74V22" style={vars({ '--turn': `${turnOf(reading?.ratio ?? 1).toFixed(2)}deg` })} />
            <circle className="sp-contrast-meter-pin" cx="75" cy="74" r="5" />
          </svg>
          <p className="sp-contrast-meter-say" role="status">
            {reading ? <strong>{reading.ratio.toFixed(1)}</strong> : null}
            {reading ? <span className="sp-contrast-meter-text">{reading.text}</span> : null}
            <span data-verdict={reading ? (reading.isFine ? 'fine' : 'low') : undefined}>{verdict}</span>
          </p>
        </div>
      </div>
    </>
  );
}
