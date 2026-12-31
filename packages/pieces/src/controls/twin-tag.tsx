'use client';

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-twin-tag';
// The two pegs, the cord under them and the size of a tag, in pixels of the drawing.
const [PEGS, CORD, WIDE] = [[84, 204] as const, 30, 116];
const ARM = CORD + 30;

const lower = (name: string): string => name.trim().toLocaleLowerCase('en');

// lint-ok: physical - two tags on a rail swing the same way in every language
const css = `
${me}{display:grid;gap:6px;width:288px}
${me}>label{font-weight:600}
${me} input{width:100%;min-height:44px;padding-inline:12px;border:1.5px solid var(--sp-edge);border-radius:10px;background:var(--sp-card)}
${me} input[aria-invalid=true]{border-color:var(--sp-bad);border-width:2.5px}
${me} svg{overflow:visible;direction:ltr}
${me}-card{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
${me}-band{fill:var(--sp-tone);transition:fill 180ms}
${me}[data-state=taken] ${me}-band{fill:var(--sp-bad)}
${me}-name{fill:var(--sp-ink);font-size:14px;font-weight:700}
${me}-name[data-empty]{fill:var(--sp-quiet);font-weight:400}
${me}-twin{opacity:0;transition:opacity 260ms ease-in}
${me}[data-state=taken] ${me}-twin{opacity:1;transition:opacity 60ms}
${me}-tick{scale:0;transform-box:fill-box;transform-origin:center;transition:scale 120ms}
${me}[data-state=free] ${me}-tick{scale:1;transition:scale var(--sp-loose)}
${me}-clack{opacity:0}
${me}-status{min-height:21px;font-size:14px;color:var(--sp-quiet);text-align:center}
${me}[data-state=taken] ${me}-status{color:var(--sp-bad-ink);font-weight:600}
${me}[data-state=free] ${me}-status{color:var(--sp-good-ink);font-weight:600}
@media (prefers-reduced-motion:reduce){${me}-band,${me}-twin,${me}[data-state] ${me}-twin,${me}-tick,${me}[data-state=free] ${me}-tick{transition:none}}
@media (forced-colors:active){${me}-card{fill:Canvas;stroke:CanvasText}${me}-name,${me}-name[data-empty]{fill:CanvasText}${me}-band{fill:CanvasText}}
`;

export interface TwinTagProps extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'type'> {
  /** Name of the field. */
  label: string;
  /** Names that are already in use, whatever their capitals. */
  taken?: readonly string[];
  /** Your own check instead of the list. Says whether a name is taken. */
  check?: (name: string) => boolean | Promise<boolean>;
  /** Words under the tags. `{name}` is what was typed. */
  labels?: { idle: string; checking: string; taken: string; free: string };
  /** Text on the tag while the field is empty. */
  empty?: string;
}

/**
 * A name field with a name tag on a hook below it. If the name is taken, the
 * tag that already has it swings down the rail and the two clack together.
 */
export function TwinTag({ label, taken = [], check, labels = { idle: 'Pick a name nobody has', checking: 'Looking through the tags', taken: '{name} is taken. Try another.', free: '{name} is free' }, empty = 'Your name', className, onChange, ...props }: TwinTagProps) {
  const [name, setName] = useState('');
  const [result, setResult] = useState<{ name: string; taken: boolean } | null>(null);
  const state = !name.trim() ? 'idle' : result?.name !== name ? 'checking' : result.taken ? 'taken' : 'free';
  const root = useRef<HTMLDivElement>(null);
  const swing = useRef([
    { angle: 0, speed: 0 },
    { angle: 0, speed: 0 },
  ]);
  const id = useId();

  const wake = useFrame(root, ({ delta, still }) => {
    const [yours, twin] = swing.current as [{ angle: number; speed: number }, { angle: number; speed: number }];
    for (const tag of swing.current) {
      if (still) tag.angle = tag.speed = 0;
      tag.speed += (-42 * Math.sin(tag.angle) - 1.5 * tag.speed) * delta;
      tag.angle += tag.speed * delta;
    }
    // Where the two tags are. When they meet they trade speed and lose a little of it.
    const gap = PEGS[1] + ARM * -Math.sin(twin.angle) - (PEGS[0] + ARM * -Math.sin(yours.angle));
    if (root.current?.dataset.state === 'taken' && gap < WIDE) {
      const closing = yours.speed - twin.speed;
      const push = (WIDE - gap) / ARM / 2;
      yours.angle += push;
      twin.angle -= push;
      if (closing < 0) {
        const lost = closing * 0.86;
        yours.speed -= lost;
        twin.speed += lost;
        if (closing < -0.5) animate(root.current.querySelector(`${me}-clack`), { opacity: [1, 1, 0], scale: ['0.6', '1.15', '1.25'] }, { duration: 260 });
      }
    }
    root.current?.querySelectorAll(`${me}-hang`).forEach((hang, index) => hang.setAttribute('transform', `rotate(${((swing.current[index]!.angle * 180) / Math.PI).toFixed(2)} ${PEGS[index]} 10)`));
    return swing.current.some((tag) => Math.abs(tag.speed) > 0.01 || Math.abs(tag.angle) > 0.002);
  });

  useEffect(() => {
    if (!name.trim()) return;
    let current = true;
    const wait = setTimeout(async () => {
      const used = await (check ? check(name.trim()) : taken.some((other) => lower(other) === lower(name)));
      if (!current) return;
      setResult({ name, taken: used });
      const [yours, twin] = swing.current as [{ angle: number; speed: number }, { angle: number; speed: number }];
      // The twin is let go from high up, so it arrives with something to say.
      if (used) Object.assign(twin, { angle: -0.8, speed: 0 });
      else yours.speed += 1.6;
      // Set here as well, so the loop knows before React has drawn.
      if (root.current) root.current.dataset.state = used ? 'taken' : 'free';
      wake();
    }, 550);
    return () => {
      current = false;
      clearTimeout(wait);
    };
    // Only a new name is a reason to look again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const tag = (peg: number, twin: boolean) => (
    <g className={classes('sp-twin-tag-hang', twin && 'sp-twin-tag-twin')}>
      <path d={`M${peg} 10L${peg - 24} ${CORD + 12}M${peg} 10L${peg + 24} ${CORD + 12}`} stroke="var(--sp-edge)" strokeWidth="1.500" />
      <path className="sp-twin-tag-card" d={`M${peg - WIDE / 2 + 10} ${CORD}H${peg + WIDE / 2 - 10}l10 10V${CORD + 56}q0 6-6 6H${peg - WIDE / 2 + 6}q-6 0-6-6V${CORD + 10}Z`} />
      <path className="sp-twin-tag-band" d={`M${peg - WIDE / 2 + 1} ${CORD + 45}h${WIDE - 2}v10q0 6-6 6H${peg - WIDE / 2 + 7}q-6 0-6-6Z`} />
      {[-24, 24].map((hole) => (
        <circle key={hole} cx={peg + hole} cy={CORD + 12} r="3.500" fill="var(--sp-paper)" stroke="var(--sp-ink)" strokeWidth="1.500" />
      ))}
      <text className="sp-twin-tag-name" data-empty={!name || undefined} x={peg} y={CORD + 34} textAnchor="middle" {...(name.length > 13 && { textLength: WIDE - 16, lengthAdjust: 'spacingAndGlyphs' })}>
        {name ? name.slice(0, 24) : empty}
      </text>
    </g>
  );

  return (
    <>
      <Style name="twin-tag">{css}</Style>
      <div ref={root} data-state={state} className={classes('sp sp-twin-tag', className)}>
        <label htmlFor={id}>{label}</label>
        <input
          autoComplete="off"
          spellCheck={false}
          {...props}
          id={id}
          type="text"
          value={name}
          aria-invalid={state === 'taken'}
          aria-describedby={`${id}status`}
          onChange={(event) => {
            setName(event.target.value);
            onChange?.(event);
            // Every key gives the tag a tap.
            swing.current[0]!.speed += event.target.value.length % 2 ? 0.55 : -0.55;
            wake();
          }}
        />
        <svg viewBox="0 0 288 100" width="288" height="100" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 10H274" stroke="var(--sp-ink)" strokeWidth="4" />
          {/* Yours first: the loop writes the angles in this order. */}
          {tag(PEGS[0], false)}
          {tag(PEGS[1], true)}
          {PEGS.map((peg) => (
            <circle key={peg} cx={peg} cy="10" r="5" fill="var(--sp-ink)" />
          ))}
          <g className="sp-twin-tag-tick">
            <circle cx={PEGS[0] + WIDE / 2 - 4} cy={CORD + 2} r="11" fill="var(--sp-good)" />
            <path d={`M${PEGS[0] + WIDE / 2 - 9} ${CORD + 2}l4 4 6-8`} stroke="#fff" strokeWidth="2.500" />
          </g>
          <path className="sp-twin-tag-clack" style={{ transformOrigin: `144px ${CORD + 30}px` }} d={`M144 ${CORD - 2}v-12M136 ${CORD}l-7-10M152 ${CORD}l7-10`} stroke="var(--sp-ink)" strokeWidth="2.500" />
        </svg>
        <div id={`${id}status`} className="sp-twin-tag-status" role="status">
          {labels[state].replace('{name}', name.trim())}
        </div>
      </div>
    </>
  );
}
