'use client';

import { useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** The stage is 300 units wide: the parcel 100, the arch lets you see from 116 to 184. */
const PARCEL = 100;
const FROM = 116;
const TO = 184;
const REST = 3;
const TRAVEL = 197;

/** Stage units to CSS, so the whole conveyor shrinks with a narrow card. */
const u = (units: number): string => `calc(${units}*var(--u))`;

const css = `
.sp-baggage-scanner{--s:1;display:grid;justify-items:center;gap:6px;width:min(100%,300px)}
.sp-baggage-scanner-stage{position:relative;width:100%;height:196px;direction:ltr;overflow:clip;container-type:inline-size}
.sp-baggage-scanner-stage>*{--u:calc(100cqi/300)}
.sp-baggage-scanner-parcel{position:absolute;top:44px;left:0;width:${u(PARCEL)};height:126px;translate:calc(var(--x)*var(--u)) 0;border-radius:10px;touch-action:none;user-select:none;cursor:grab} /* lint-ok: physical - a conveyor has a left end */
.sp-baggage-scanner-parcel:active{cursor:grabbing}
.sp-baggage-scanner-box{width:100%;height:100%;border-radius:10px;background:var(--sp-soft);border:2px solid var(--sp-edge);position:relative;overflow:clip}
.sp-baggage-scanner-box::before{content:'';position:absolute;top:0;bottom:0;left:38%;width:22%;background:var(--sp-tone);opacity:.85} /* lint-ok: physical - tape on a parcel */
.sp-baggage-scanner-ticket{position:absolute;bottom:8px;inset-inline:5px;padding:5px 6px;border-radius:5px;background:var(--sp-card);font-size:12px;line-height:1.35;direction:inherit}
.sp-baggage-scanner-ticket b{display:block}
.sp-baggage-scanner-window{position:absolute;top:30px;left:${u(FROM)};width:${u(TO - FROM)};height:142px;overflow:clip;pointer-events:none;background:oklch(.24 .065 262)} /* lint-ok: physical - a conveyor has a left end */
.sp-baggage-scanner-film{position:absolute;top:14px;left:${u(-FROM)};width:${u(PARCEL)};height:126px;translate:calc(var(--x)*var(--u)) 0;border-radius:10px;background:oklch(.34 .085 255);border:2px solid oklch(.66 .11 245)} /* lint-ok: physical - a conveyor has a left end */
.sp-baggage-scanner-film svg{position:absolute;inset:0;width:100%;height:100%;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}
.sp-baggage-scanner-film [data-kind=cloth]{stroke:oklch(.8 .15 65);fill:oklch(.8 .15 65/.3)}
.sp-baggage-scanner-film [data-kind=metal]{stroke:oklch(.86 .1 220);fill:oklch(.86 .1 220/.3)}
.sp-baggage-scanner-film [data-kind=other]{stroke:oklch(.85 .17 150);fill:oklch(.85 .17 150/.28)}
.sp-baggage-scanner-beam{position:absolute;top:30px;left:${u(FROM)};width:${u(TO - FROM)};height:142px;pointer-events:none;background:linear-gradient(90deg,transparent 46%,oklch(.9 .1 220/.55) 49% 51%,transparent 54%);animation:sp-baggage-scanner-sweep 1800ms ease-in-out infinite alternate} /* lint-ok: physical - a conveyor has a left end */
@keyframes sp-baggage-scanner-sweep{from{translate:-30% 0}to{translate:30% 0}}
.sp-baggage-scanner-post{position:absolute;top:30px;width:${u(10)};height:142px;background:var(--sp-ink);pointer-events:none}
.sp-baggage-scanner-lintel{position:absolute;top:2px;left:${u(FROM - 20)};width:${u(TO - FROM + 40)};height:36px;border-radius:14px 14px 8px 8px;background:var(--sp-ink);display:grid;place-items:center;pointer-events:none} /* lint-ok: physical - a conveyor has a left end */
.sp-baggage-scanner-lamp{width:36px;height:8px;border-radius:4px;background:color-mix(in srgb,var(--sp-paper) 30%,transparent);transition:background-color 160ms}
.sp-baggage-scanner-flap{position:absolute;top:34px;width:${u((TO - FROM) / 5 - 2)};height:18px;border-radius:0 0 6px 6px;background:var(--sp-ink);opacity:.6;transform-origin:50% 0;rotate:var(--lean);transition:rotate var(--sp-loose) calc(var(--i)*40ms);pointer-events:none}
.sp-baggage-scanner-belt{position:absolute;top:172px;left:0;right:0;height:18px;border-radius:9px;background:repeating-linear-gradient(90deg,var(--sp-edge) 0 3px,var(--sp-soft) 3px 18px);background-position:calc(var(--x)*var(--u)) 0;border:2px solid var(--sp-ink)} /* lint-ok: physical - a belt spans the stage */
.sp-baggage-scanner-list{display:flex;flex-wrap:wrap;justify-content:center;width:100%;gap:5px;min-height:52px;align-content:start}
.sp-baggage-scanner-list li{padding:3px 8px;border-radius:99px;font-size:12px;border:1.5px dashed var(--sp-edge);color:var(--sp-quiet);transition:scale var(--sp-pop),background-color 160ms}
.sp-baggage-scanner-list li[data-in]{border:1.5px solid var(--sp-ink);background:var(--sp-ink);color:var(--sp-paper);scale:1.06}
.sp-baggage-scanner input{direction:ltr;width:200px;height:28px;accent-color:var(--sp-tone)}
@media (prefers-reduced-motion:reduce){.sp-baggage-scanner-beam{animation:none}.sp-baggage-scanner-flap,.sp-baggage-scanner-list li{transition:none;rotate:0deg}}
@media (forced-colors:active){.sp-baggage-scanner-post,.sp-baggage-scanner-lintel{border:2px solid CanvasText}}
`;

export interface ScannedThing {
  /** What it is, such as “Boots”. */
  name: string;
  /** How far along the parcel its middle is, from 0 to 100. */
  at: number;
  /** Cloth shows orange, metal blue and the rest green, like a real scanner. */
  kind: 'cloth' | 'metal' | 'other';
  /** Its outline, drawn on a parcel 100 by 126. */
  path: string;
}

export interface BaggageScannerProps extends ComponentProps<'div'> {
  /** What is written on the parcel. */
  children: ReactNode;
  /** What is packed in it. */
  things: readonly ScannedThing[];
  /** Name of the slider that moves the parcel. */
  label?: string;
}

/** A parcel you drag through a scanner arch. The part inside the arch turns see-through and shows what is packed. */
export function BaggageScanner({ children, things, label = 'Move the parcel through the scanner', className, ...props }: BaggageScannerProps) {
  const [x, setX] = useState(REST);
  const [lean, setLean] = useState(0);
  const grab = useRef({ at: 0, x: 0, last: 0, scale: 1 });
  const clamp = (value: number): number => Math.min(TRAVEL, Math.max(REST, value));
  const inside = x + PARCEL > FROM && x < TO;

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const stage = event.currentTarget.parentElement;
    // Screen pixels in one stage unit.
    const scale = stage ? stage.getBoundingClientRect().width / 300 : 1;
    grab.current = { at: event.clientX, x, last: event.clientX, scale: scale || 1 };
  };
  const move = (event: PointerEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const state = grab.current;
    setX(clamp(state.x + (event.clientX - state.at) / state.scale));
    // The curtain strips are pushed the way the parcel goes.
    setLean(Math.max(-28, Math.min(28, (state.last - event.clientX) * 2.5)));
    state.last = event.clientX;
  };
  const rest = (): void => setLean(0);

  return (
    <>
      <Style name="baggage-scanner">{css}</Style>
      <div {...props} className={classes('sp sp-baggage-scanner', className)}>
        <div className="sp-baggage-scanner-stage" style={vars({ '--x': x, '--lean': `${inside ? lean : 0}deg` })}>
          <div className="sp-baggage-scanner-belt" />
          <div data-grab className="sp-baggage-scanner-parcel" onPointerDown={down} onPointerMove={move} onPointerUp={rest} onPointerCancel={rest}>
            <div className="sp-baggage-scanner-box">
              <div className="sp-baggage-scanner-ticket">{children}</div>
            </div>
          </div>
          <div className="sp-baggage-scanner-window" aria-hidden="true">
            <div className="sp-baggage-scanner-film">
              <svg viewBox="0 0 100 126" preserveAspectRatio="none">
                {things.map((thing) => (
                  <path key={thing.name} data-kind={thing.kind} d={thing.path} />
                ))}
              </svg>
            </div>
          </div>
          <div className="sp-baggage-scanner-beam" aria-hidden="true" />
          <span className="sp-baggage-scanner-post" style={{ left: u(FROM - 10) }} />
          <span className="sp-baggage-scanner-post" style={{ left: u(TO) }} />
          {[0, 1, 2, 3, 4].map((index) => (
            <span key={index} className="sp-baggage-scanner-flap" style={{ ...vars({ '--i': index }), left: u(FROM + 1 + index * ((TO - FROM) / 5)) }} />
          ))}
          <div className="sp-baggage-scanner-lintel">
            <span className="sp-baggage-scanner-lamp" style={{ background: inside ? 'var(--sp-4)' : undefined }} />
          </div>
        </div>
        <input type="range" min={REST} max={TRAVEL} value={Math.round(x)} aria-label={label} onChange={(event) => setX(Number(event.target.value))} />
        <ul className="sp-baggage-scanner-list">
          {things.map((thing) => (
            <li key={thing.name} data-in={(x + thing.at > FROM && x + thing.at < TO) || undefined}>
              {thing.name}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
