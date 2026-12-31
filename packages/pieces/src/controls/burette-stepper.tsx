'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { scaleOf } from '../kit/pointer.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-burette-stepper';
/** Pixels of dragging from shut to wide open. */
const REACH = 44;
/** From the nozzle to the bottom of the beaker. */
const [NOZZLE, FLOOR] = [190, 270];

// lint-ok: physical - glassware is a picture, the same in both directions
const css = `
${me}{display:flex;align-items:center;gap:8px;width:288px}
${me}-glass{position:relative;flex:none;width:136px;height:276px;direction:ltr}
${me} svg{overflow:visible}
${me}-tap{position:absolute;left:24px;top:142px;width:88px;height:56px;border-radius:14px;touch-action:none;cursor:grab;user-select:none}
${me}-tap:active{cursor:grabbing}
${me}-key{transform-origin:68px 164px;rotate:calc(var(--open)*-90deg);transition:rotate var(--sp-press)}
${me}-level{translate:0 var(--drop);transition:translate var(--sp-move)}
${me}-catch{transform-origin:68px ${FLOOR}px;scale:1 var(--fill);transition:scale var(--sp-loose)}
${me}-stream{opacity:0;transform-origin:68px ${NOZZLE}px;scale:.4 1;transition:opacity 90ms,scale var(--sp-pop)}
${me}[data-stream] ${me}-stream{opacity:1;scale:1 1}
${me}-ripple{fill:none;stroke:var(--sp-tone);stroke-width:2;opacity:0;transform-box:fill-box;transform-origin:center}
${me}-side{display:grid;justify-items:start;gap:6px;min-width:0}
${me}-side label{font-weight:600}
${me}-amount{display:flex;align-items:baseline;gap:4px;transform-origin:left bottom}
${me}-amount input{width:2.3ch;font-size:56px;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums;text-align:end;border-bottom:2px solid var(--sp-edge);border-radius:2px;appearance:textfield;-moz-appearance:textfield}
${me}-amount input::-webkit-inner-spin-button{appearance:none}
${me}-hint{color:var(--sp-quiet);font-size:13px;line-height:1.35}
${me}-empty{min-height:44px;padding-inline:14px;margin-block-start:6px;border:1.5px solid var(--sp-edge);border-radius:10px;font-size:14px;font-weight:600;transition:scale var(--sp-press)}
${me}-empty:active{scale:.95}
@media (prefers-reduced-motion:reduce){${me}-key,${me}-level,${me}-catch,${me}-stream,${me}-empty{transition:none}}
@media (forced-colors:active){${me}-liquid{fill:CanvasText}${me}-glassline{stroke:CanvasText}}
`;

export interface BuretteStepperProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What is being measured out. Names the number. */
  label: string;
  /** Unit of one drop. */
  unit?: string;
  /** Where it starts. */
  defaultValue?: number;
  /** What the tube holds. */
  max?: number;
  /** Called with the new amount. */
  onValueChange?: (value: number) => void;
  /** Names of the tap and the reset button, and the line that explains the tap. */
  labels?: { tap: string; empty: string; hint: string };
}

/**
 * A stepper that is a burette. Hold the tap for single drips, drag it further
 * open for a faster run, up to a steady thread. Every drop counts one.
 */
export function BuretteStepper({ label, unit = 'ml', defaultValue = 8, max = 50, onValueChange, labels = { tap: 'Tap, hold to pour', empty: 'Start over', hint: 'Hold the tap. Drag to open it more.' }, className, ...props }: BuretteStepperProps) {
  const [value, setValue] = useState(defaultValue);
  const root = useRef<HTMLDivElement>(null);
  const flow = useRef({ open: 0, from: null as null | [number, number], timer: 0, next: 0, started: 0, amount: defaultValue, coming: 0, drop: 0 });
  const id = useId();
  const clip = useId();
  const surface = (amount: number): number => FLOOR - 4 - (amount / max) * 46;

  const commit = (amount: number): void => {
    flow.current.amount = amount;
    setValue(amount);
    onValueChange?.(amount);
  };

  const land = (): void => {
    const state = flow.current;
    state.coming -= 1;
    if (state.amount >= max) return;
    commit(state.amount + 1);
    animate(root.current?.querySelector(`${me}-amount`), { scale: ['1.09', '1'] }, { spring: 'pop' });
    animate(root.current?.querySelector(`${me}-ripple`), { opacity: [1, 0], scale: ['0.2 0.5', '1 1'] }, { duration: 320 });
  };

  const fall = (): void => {
    const state = flow.current;
    if (state.amount + state.coming >= max) return;
    state.coming += 1;
    state.drop = (state.drop + 1) % 6;
    const drop = root.current?.querySelectorAll(`${me}-drop`)[state.drop];
    const distance = surface(state.amount) - NOZZLE;
    // A drop swells on the nozzle, lets go, and stretches as it speeds up.
    const flight = animate(drop, { translate: ['0 0', '0 1px', `0 ${distance}px`], scale: ['0.4', '1 1', '0.75 1.5'], opacity: [1, 1, 1], offset: [0, 0.3, 1] }, { duration: 300, easing: 'cubic-bezier(.55,0,.9,.6)' });
    if (flight) flight.onfinish = land;
    else land();
  };

  const pace = (): number => 55 + 420 * (1 - flow.current.open) ** 1.7;

  const setOpen = (open: number): void => {
    const state = flow.current;
    state.open = open;
    root.current?.style.setProperty('--open', String(open));
    root.current?.toggleAttribute('data-stream', open > 0.85 && state.amount < max);
    // Opening further must be felt at once, not after the drip that was already due.
    if (state.timer && state.next - performance.now() > pace()) schedule(pace());
  };

  const schedule = (wait: number): void => {
    const state = flow.current;
    clearTimeout(state.timer);
    state.next = performance.now() + wait;
    state.timer = window.setTimeout(() => {
      // Without a pointer to drag, holding on opens the tap by itself.
      if (!state.from) setOpen(Math.min(1, Math.max(0, (performance.now() - state.started - 600) / 1800)));
      fall();
      schedule(pace());
    }, wait);
  };

  const start = (from: [number, number] | null): void => {
    const state = flow.current;
    if (state.timer) return;
    state.from = from;
    state.started = performance.now();
    fall();
    schedule(pace());
  };

  const stop = (): void => {
    const state = flow.current;
    clearTimeout(state.timer);
    state.timer = 0;
    setOpen(0);
  };

  useEffect(() => () => clearTimeout(flow.current.timer), []);

  const move = ({ clientX, clientY, currentTarget }: PointerEvent<HTMLElement>): void => {
    const { from, timer } = flow.current;
    if (from && timer) setOpen(Math.min(1, Math.hypot(clientX - from[0], clientY - from[1]) / scaleOf(currentTarget.parentElement) / REACH));
  };

  return (
    <>
      <Style name="burette-stepper">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-burette-stepper', className)} style={{ ...props.style, ...vars({ '--open': 0 }) }}>
        <div className="sp-burette-stepper-glass">
          <svg viewBox="0 0 136 276" width="136" height="276" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <clipPath id={clip}>
              <rect x="55" y="6" width="26" height="142" rx="4" />
            </clipPath>
            <g clipPath={`url(#${clip})`}>
              <g className="sp-burette-stepper-level" style={vars({ '--drop': `${(value / max) * 112}px` })}>
                <path className="sp-burette-stepper-liquid" d="M55 20q13 8 26 0V300H55Z" fill="var(--sp-tone)" />
              </g>
            </g>
            <path className="sp-burette-stepper-glassline" d="M54 4V142q0 8 8 10h12q8-2 8-10V4M50 4h36M62 176l3 12h6l3-12" stroke="var(--sp-ink)" strokeWidth="2.5" />
            <path d="M59 12V136" stroke="#fff" strokeWidth="2.5" opacity=".5" />
            {Array.from({ length: 11 }, (_, mark) => (
              <path key={mark} d={`M${mark % 5 ? 74 : 68} ${20 + mark * 11.2}H81`} stroke="var(--sp-ink)" strokeWidth="1.5" />
            ))}
            <rect x="50" y="153" width="36" height="22" rx="6" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="2.5" />
            <g className="sp-burette-stepper-key" data-grab>
              <rect x="30" y="158" width="76" height="12" rx="6" fill="var(--sp-ink)" />
              <circle cx="68" cy="164" r="4" fill="var(--sp-paper)" />
            </g>
            <path className="sp-burette-stepper-stream" d={`M68 ${NOZZLE}V${surface(value)}`} stroke="var(--sp-tone)" strokeWidth="4" />
            {Array.from({ length: 6 }, (_, index) => (
              <circle key={index} className="sp-burette-stepper-drop" cx="68" cy={NOZZLE + 3} r="4" fill="var(--sp-tone)" opacity="0" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            ))}
            <g className="sp-burette-stepper-catch" style={vars({ '--fill': value / max })}>
              <path className="sp-burette-stepper-liquid" d={`M39 ${FLOOR - 50}H97V${FLOOR - 6}q0 6-6 6H45q-6 0-6-6Z`} fill="var(--sp-tone)" />
            </g>
            <ellipse className="sp-burette-stepper-ripple" cx="68" cy={surface(value)} rx="22" ry="4" />
            <path className="sp-burette-stepper-glassline" d={`M32 204q5 2 5 8V${FLOOR - 6}q0 8 8 8h46q8 0 8-8V204`} stroke="var(--sp-ink)" strokeWidth="2.5" />
            <path d={`M43 214V${FLOOR - 10}`} stroke="#fff" strokeWidth="2.5" opacity=".5" />
          </svg>
          <button
            type="button"
            className="sp-burette-stepper-tap"
            aria-label={labels.tap}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              start([event.clientX, event.clientY]);
            }}
            onPointerMove={move}
            onPointerUp={stop}
            onLostPointerCapture={stop}
            onKeyDown={(event) => {
              if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) start(null);
              if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
            }}
            onKeyUp={(event) => {
              if (event.key === 'Enter' || event.key === ' ') stop();
            }}
            onBlur={stop}
            onContextMenu={(event) => event.preventDefault()}
          />
        </div>
        <div className="sp-burette-stepper-side">
          <label htmlFor={id}>{label}</label>
          <span className="sp-burette-stepper-amount">
            <input id={id} type="number" min={0} max={max} value={value} onChange={(event) => commit(Math.min(max, Math.max(0, Math.round(Number(event.target.value)))))} />
            <span>{unit}</span>
          </span>
          <span className="sp-burette-stepper-hint">{labels.hint}</span>
          <button type="button" className="sp-burette-stepper-empty" onClick={() => commit(0)}>
            {labels.empty}
          </button>
        </div>
      </div>
    </>
  );
}
