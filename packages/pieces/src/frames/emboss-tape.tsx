'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { letters, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const CELL = 22;

const css = `
.sp-emboss-tape{--tape:var(--sp-tone);--letter:var(--sp-on-tone);display:grid;gap:18px;width:min(100%,360px)}
.sp-emboss-tape-bench{position:relative;height:96px;direction:ltr}
/* lint-ok: physical - the machine feeds tape out to the left in every language */
.sp-emboss-tape-clip{position:absolute;inset:0 62px 0 0;container-type:inline-size}
.sp-emboss-tape-strip{position:absolute;top:28px;right:0;display:flex;height:42px;padding-inline:10px;background:linear-gradient(#ffffff40,#fff0 30% 68%,#0003),var(--tape);box-shadow:0 7px 9px -7px #0009}
.sp-emboss-tape-curl{position:absolute;top:0;bottom:0;right:100%;width:22px;transform-origin:100% 50%;transform:perspective(70px) rotateY(48deg);border-radius:9px 0 0 9px/50% 0 0 50%;background:linear-gradient(90deg,#0009,#0002 22%,#fff9 52%,#fff0 72%,#0004),var(--tape)}
.sp-emboss-tape-cell{width:var(--cell);display:grid;place-items:center;font:800 clamp(13px,var(--cell)*1.1,21px)/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--letter);text-transform:uppercase;text-shadow:0 -1px 0 #fff8,0 2px 1px #0008;white-space:pre;transform:scaleY(1.35);animation:sp-emboss-tape-punch 300ms cubic-bezier(.3,0,.2,1) both}
.sp-emboss-tape-head{position:absolute;right:4px;top:8px;bottom:8px;width:58px;border-radius:8px 12px 12px 8px;background:var(--sp-ink)}
.sp-emboss-tape-head::before{content:'';position:absolute;left:0;top:18px;bottom:18px;width:6px;background:var(--sp-paper);opacity:.35}
.sp-emboss-tape-die{position:absolute;right:73px;top:2px;width:${CELL}px;height:20px;border-radius:2px 2px 7px 7px;background:var(--sp-ink);animation:sp-emboss-tape-die 220ms ease-out}
.sp-emboss-tape-die::after{content:'';position:absolute;left:100%;top:3px;width:20px;height:7px;background:var(--sp-ink)}
.sp-emboss-tape-window{position:absolute;right:13px;top:50%;width:36px;height:36px;margin-top:-18px;display:grid;place-items:center;overflow:clip;border-radius:50%;background:var(--sp-paper);color:var(--sp-ink);font:800 20px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-transform:uppercase}
.sp-emboss-tape-window b{animation:sp-emboss-tape-roll 220ms var(--sp-out)}
.sp-emboss-tape-field{display:grid;gap:6px;font-weight:600;font-size:14px}
.sp-emboss-tape-field input{min-height:44px;padding:0 14px;border-radius:10px;border:1.5px solid var(--sp-edge);background:var(--sp-card);font-weight:400;font-size:16px}
@keyframes sp-emboss-tape-punch{0%{color:transparent;text-shadow:none;scale:1.7}45%{scale:.82}75%{scale:1.08}}
@keyframes sp-emboss-tape-die{40%{translate:0 24px}}
@keyframes sp-emboss-tape-roll{from{translate:0 -28px}}
@media (prefers-reduced-motion:reduce){.sp-emboss-tape-cell,.sp-emboss-tape-die,.sp-emboss-tape-window b{animation:none}}
@media (forced-colors:active){.sp-emboss-tape-strip,.sp-emboss-tape-head{border:1px solid}}
`;

export interface EmbossTapeProps extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'onChange'> {
  /** The name of the text field. */
  label?: string;
  /** What is on the tape to begin with. */
  defaultValue?: string;
  /** Called with the text on every key. */
  onValueChange?: (value: string) => void;
  /** The colour of the plastic. White letters have to be readable on it. */
  tape?: string;
}

/** A label maker: what you type is punched white into a plastic strip that clicks forward one notch per letter. */
export function EmbossTape({ label = 'Label text', defaultValue = '', onValueChange, tape, maxLength = 14, className, style, ...props }: EmbossTapeProps) {
  const [text, setText] = useState(defaultValue);
  const id = useId();
  const cells = letters(text);
  const strip = useRef<HTMLDivElement>(null);

  return (
    <>
      <Style name="emboss-tape">{css}</Style>
      <div className={classes('sp sp-emboss-tape', className)} style={{ ...(tape ? vars({ '--tape': tape }) : {}), ...style }}>
        <div className="sp-emboss-tape-bench" aria-hidden="true">
          <div className="sp-emboss-tape-clip">
            {/* Every letter pushes the strip on by one notch. */}
            <div ref={strip} className="sp-emboss-tape-strip" style={vars({ '--cell': `clamp(12px, (100cqw - 42px) / ${Math.max(1, cells.length)}, ${CELL}px)` })}>
              <span className="sp-emboss-tape-curl" />
              {cells.map((cell, index) => (
                <span key={`${index} ${cell}`} className="sp-emboss-tape-cell" style={{ animationDelay: cells.length > defaultValue.length || text !== defaultValue ? '0ms' : `${index * 90}ms` }}>
                  {cell}
                </span>
              ))}
            </div>
          </div>
          <span className="sp-emboss-tape-head">
            <span className="sp-emboss-tape-window">
              <b key={text}>{cells.findLast((cell) => cell.trim())}</b>
            </span>
          </span>
          <span key={text} className="sp-emboss-tape-die" />
        </div>
        <label className="sp-emboss-tape-field" htmlFor={id}>
          {label}
          <input
            {...props}
            id={id}
            type="text"
            maxLength={maxLength}
            value={text}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => {
              const added = event.target.value.length > text.length;
              animate(strip.current, { translate: [`${added ? CELL * 0.7 : -CELL * 0.7}px 0`, '0 0'] }, { spring: 'press', delay: added ? 90 : 0, fill: 'backwards' });
              setText(event.target.value);
              onValueChange?.(event.target.value);
            }}
          />
        </label>
      </div>
    </>
  );
}
