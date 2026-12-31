import type { ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
@property --sp-gauze-scrim-open{syntax:'<percentage>';inherits:false;initial-value:150%}
.sp-gauze-scrim{position:relative;width:100%;height:calc(var(--h)*3);view-timeline:--sp-gauze-scrim block}
.sp-gauze-scrim-stage{position:sticky;top:0;height:var(--h);overflow:clip;background:#100d1c}
.sp-gauze-scrim-stage svg{position:absolute;inset:0;width:100%;height:100%}
.sp-gauze-scrim-paint{opacity:.07;-webkit-mask-image:radial-gradient(circle at 50% 64%,#0000 calc(var(--sp-gauze-scrim-open) - 45%),#000 var(--sp-gauze-scrim-open));mask-image:radial-gradient(circle at 50% 64%,#0000 calc(var(--sp-gauze-scrim-open) - 45%),#000 var(--sp-gauze-scrim-open))}
.sp-gauze-scrim-weave{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#fff1 0 1px,#0000 1px 2px,#0002 2px 3px,#0000 3px 4px),repeating-linear-gradient(#ffffff0d 0 1px,#0000 1px 2px,#0002 2px 3px,#0000 3px 4px)}
.sp-gauze-scrim-folds{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#0000 0 40px,#0000000d 62px,#ffffff12 84px,#0000 110px)}
.sp-gauze-scrim-pipe{position:absolute;inset-inline:0;height:9px;background:linear-gradient(#8a6a48,#3d2b1c)}
@supports (animation-timeline:view()){
.sp-gauze-scrim-paint{animation:sp-gauze-scrim-paint linear both;animation-timeline:--sp-gauze-scrim;animation-range:contain 8% contain 88%}
.sp-gauze-scrim-lamp,.sp-gauze-scrim-set{animation:sp-gauze-scrim-lamp linear both;animation-timeline:--sp-gauze-scrim;animation-range:contain 0% contain 85%}
.sp-gauze-scrim-set{animation-name:sp-gauze-scrim-set}
}
@keyframes sp-gauze-scrim-paint{0%{--sp-gauze-scrim-open:0%;opacity:1}55%{opacity:1}100%{--sp-gauze-scrim-open:150%;opacity:.07}}
@keyframes sp-gauze-scrim-lamp{from{translate:0 46%;opacity:0}25%{opacity:.5}to{translate:0 0;opacity:1}}
@keyframes sp-gauze-scrim-set{from{opacity:0}30%{opacity:.15}to{opacity:1}}
@media (prefers-reduced-motion:reduce){@keyframes sp-gauze-scrim-lamp{from{opacity:0}to{opacity:1}}}
@media (forced-colors:active){.sp-gauze-scrim-weave,.sp-gauze-scrim-folds{display:none}}
`;

/** A spruce as a stack of boughs, standing on (x, y). */
const spruce = (x: number, y: number, tall: number): string => {
  let path = `M${x} ${y - tall}`;
  for (let step = 1; step <= 5; step++) path += `L${x + step * tall * 0.07} ${y - tall + step * tall * 0.19}L${x + step * tall * 0.02} ${y - tall + step * tall * 0.17}`;
  path += `L${x + 3} ${y}L${x - 3} ${y}`;
  for (let step = 5; step >= 1; step--) path += `L${x - step * tall * 0.02} ${y - tall + step * tall * 0.17}L${x - step * tall * 0.07} ${y - tall + step * tall * 0.19}`;
  return `${path}Z`;
};

export interface GauzeScrimProps extends ComponentProps<'div'> {
  /** Height of the stage in pixels. It stays put while you scroll through three times that. */
  height?: number;
  /** Colour of the light behind the gauze. */
  glow?: string;
}

/** A painted gauze that is opaque until the light goes behind it. Scroll, and a second scene shows through the weave. */
export function GauzeScrim({ height = 330, glow = '#ffab45', className, children, style, ...props }: GauzeScrimProps) {
  return (
    <>
      <Style name="gauze-scrim">{css}</Style>
      <div {...props} className={classes('sp sp-gauze-scrim', className)} style={{ ...vars({ '--h': `${height}px` }), ...style }}>
        <div className="sp-gauze-scrim-stage">
          {/* Behind: the lamp, and the set it throws into silhouette. */}
          <svg className="sp-gauze-scrim-lamp" viewBox="0 0 400 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <radialGradient id="sp-gauze-scrim-light" cx="200" cy="270" r="300" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#ffe9b0" />
                <stop offset=".3" stopColor={glow} />
                <stop offset=".65" stopColor="#8f2f5c" />
                <stop offset="1" stopColor="#1b1438" />
              </radialGradient>
            </defs>
            <rect x="-100" y="-100" width="600" height="700" fill="url(#sp-gauze-scrim-light)" />
          </svg>
          <svg className="sp-gauze-scrim-set" viewBox="0 0 400 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <g fill="#130b16">
              <path d="M-20 440V338Q90 305 200 330T420 322V440Z" />
              <path d={`${spruce(52, 340, 190)}${spruce(98, 330, 118)}${spruce(352, 332, 160)}`} />
              {/* A cabin with its windows left open to the light. */}
              <path fillRule="evenodd" d="M214 330V268L207 271L261 222L316 271L308 268V330ZM232 282h20v22h-20zM272 282h20v22h-20z" />
              <path d="M284 244V220h12v34z" />
              {/* Someone on the way home with a pole, and a dog. */}
              <circle cx="163" cy="276" r="8" />
              <path d="M156 286q10 -4 16 2l4 22h-6l1 26h-6l-4 -22l-7 22h-6l5 -27zM176 262l3 1l-13 72h-3zM173 292l-12 8l-3 -5l13 -8z" />
              <path d="M128 336l2 -15l4 -2l1 -9l4 5h4l-1 7h11l5 -7l-2 9l1 12h-3l-2 -8h-11l-3 8h-3l1 -8z" />
            </g>
            <path d="M243 282v22M232 293h20M282 282v22M272 293h20" stroke="#130b16" strokeWidth="2.5" />
            <path d="M290 214q-10 -14 2 -24t-2 -26" fill="none" stroke="#130b16" strokeWidth="5" strokeLinecap="round" opacity=".5" />
            <circle cx="290" cy="92" r="24" fill="#fff1c9" />
            <path d="M120 100q8 -8 16 0q8 -8 16 0M160 130q6 -6 12 0q6 -6 12 0" fill="none" stroke="#130b16" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          {/* In front: the same gauze painted as a summer's day. */}
          <svg className="sp-gauze-scrim-paint" viewBox="0 0 400 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="400" height="420" fill="#8fc3d9" />
            <path d="M0 150Q100 120 200 140T400 120V210H0Z" fill="#b9dbe2" />
            <circle cx="96" cy="96" r="34" fill="#ffd867" />
            <path d="M40 130h70a14 14 0 0 0 -18 -18a22 22 0 0 0 -40 4a14 14 0 0 0 -12 14ZM260 84h80a15 15 0 0 0 -20 -19a25 25 0 0 0 -44 6a15 15 0 0 0 -16 13Z" fill="#fdf8ea" />
            <path d="M-20 260L90 150l50 48l46 -62l86 100l40 -44l110 96v40H-20Z" fill="#6f86a8" />
            <path d="M90 150l-24 24l14 -3l10 9l12 -10l14 4ZM186 136l-24 33l13 -5l11 11l11 -12l18 8Z" fill="#fdf8ea" />
            <path d="M-20 270Q110 225 220 262T420 245V440H-20Z" fill="#6f9c5c" />
            <path d="M-20 318Q130 286 260 320T420 312V440H-20Z" fill="#3f7fa0" />
            <path d="M40 346h60M250 360h90M130 388h80M300 398h50M30 396h40" stroke="#bfe0e4" strokeWidth="4" strokeLinecap="round" />
            <path d="M-20 420Q60 350 170 420V440H-20ZM250 430Q330 355 420 372V440H250Z" fill="#c99a4b" />
            {[
              [222, 262, '#b8483a'],
              [262, 252, '#e8b14c'],
              [300, 265, '#b8483a'],
            ].map(([x, y, colour]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <path d="M0 0h32v26H0z" fill="#f4ead2" />
                <path d="M-5 2L16 -17L37 2Z" fill={String(colour)} />
                <path d="M7 9h7v8H7zM20 9h7v8h-7z" fill="#35506b" />
              </g>
            ))}
            <path d={`${spruce(34, 330, 130)}${spruce(68, 318, 92)}${spruce(368, 312, 116)}`} fill="#27573f" />
            <path d="M0 0h400v26Q350 58 300 26Q250 58 200 26Q150 58 100 26Q50 58 0 26Z" fill="#8c2b33" />
            <path d="M0 26Q50 58 100 26Q150 58 200 26Q250 58 300 26Q350 58 400 26" fill="none" stroke="#e8b14c" strokeWidth="4" />
          </svg>
          <span className="sp-gauze-scrim-folds" />
          <span className="sp-gauze-scrim-weave" />
          <span className="sp-gauze-scrim-pipe" style={{ top: 0 }} />
          <span className="sp-gauze-scrim-pipe" style={{ bottom: 0 }} />
          {children}
        </div>
      </div>
    </>
  );
}
