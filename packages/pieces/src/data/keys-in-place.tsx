'use client';

import { Fragment, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** The board in units of one key: the keys of each row with their widths. */
const ROWS: readonly (readonly (readonly [string, number])[])[] = [
  [['Esc', 1.4], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1]],
  [['Tab', 1.25], ...[...'QWERTYUIOP'].map((key) => [key, 1] as const)],
  [['Caps', 1.6], ...[...'ASDFGHJKL;'].map((key) => [key, 1] as const), ['↵', 1.2]],
  [['Shift', 2.1], ...[...'ZXCVBNM,.'].map((key) => [key, 1] as const)],
  [['Ctrl', 1.5], ['Alt', 1.2], ['⌘', 1.3], ['Space', 5], ['AltGr', 1.2]],
];
const WIDE = 12;
/** A row is a little taller than a key is wide, so there is room for the letter. */
const TALL = 1.2;

interface Spot {
  x: number;
  y: number;
  width: number;
}

const SPOTS = new Map<string, Spot>(
  ROWS.flatMap((row, y) => {
    let x = (WIDE - row.reduce((sum, [, width]) => sum + width, 0)) / 2;
    return row.map(([key, width]) => {
      const spot = [key, { x, y, width }] as const;
      x += width;
      return spot;
    });
  }),
);

/** Touch typing: which finger owns which key, and where that finger rests. */
const FINGERS: readonly (readonly [finger: string, rest: string, keys: string])[] = [
  ['left little finger', 'A', 'Esc 1 Tab Q A Caps Shift Z Ctrl'],
  ['left ring finger', 'S', '2 W S X'],
  ['left middle finger', 'D', '3 E D C'],
  ['left index finger', 'F', '4 5 R T F G V B'],
  ['right index finger', 'J', '6 7 Y U H J N M'],
  ['right middle finger', 'K', '8 I K ,'],
  ['right ring finger', 'L', '9 O L .'],
  ['right little finger', ';', '0 P ; ↵'],
  ['left thumb', 'Space', 'Alt ⌘ Space'],
  ['right thumb', 'Space', 'AltGr'],
];

const fingerFor = (key: string) => FINGERS.find(([, , keys]) => keys.split(' ').includes(key));
const percent = (units: number): string => `${((units / WIDE) * 100).toFixed(3)}%`;

const css = `
.sp-keys-in-place{display:grid;gap:16px;width:min(100%,360px);color:var(--sp-ink);text-align:center}
.sp-keys-in-place-text{margin:0;font-size:17px;line-height:2.2}
.sp-keys-in-place-combo{display:inline-flex;gap:4px;vertical-align:middle;margin-inline:2px;border-radius:8px;min-height:44px;align-items:center;direction:ltr}
.sp-keys-in-place-slot{position:relative;display:inline-grid;place-items:center;min-width:32px;height:32px;padding:0 8px;border-radius:7px;border:1.5px dashed var(--sp-edge);font-family:inherit;font-size:13px;font-weight:600;line-height:1}
.sp-keys-in-place-slot>span:first-child{visibility:hidden}
.sp-keys-in-place-cap{position:absolute;z-index:2;inset:-1.5px;display:grid;place-items:center;border-radius:7px;background:var(--sp-card);border:1.5px solid var(--sp-ink);box-shadow:0 3px 0 var(--sp-ink);pointer-events:none;transition:translate 320ms var(--sp-out),inset 320ms var(--sp-out),background-color 160ms,color 160ms,box-shadow 160ms}
.sp-keys-in-place-board{position:relative;direction:ltr;aspect-ratio:${WIDE}/${ROWS.length * TALL};opacity:.55;transition:opacity 200ms}
.sp-keys-in-place-key{position:absolute;height:${100 / ROWS.length}%;padding:2px 1.5px}
.sp-keys-in-place-key span{display:grid;place-items:center;height:100%;border:1px solid var(--sp-edge);border-radius:5px;font-size:12px;letter-spacing:-.04em;color:var(--sp-quiet)}
.sp-keys-in-place-key[data-rest] span{border-color:var(--sp-ink);border-bottom-width:3px;color:var(--sp-ink)}
.sp-keys-in-place-key[data-used] span{color:transparent;border-style:dashed}
.sp-keys-in-place-reach{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:1}
.sp-keys-in-place-reach path{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 120ms,opacity 120ms;opacity:0}
.sp-keys-in-place-reach circle{fill:var(--sp-tone);opacity:0;transition:opacity 120ms}
.sp-keys-in-place-say{margin:0;font-size:13px;line-height:1.5;color:var(--sp-quiet);min-height:3em;text-wrap:balance}
.sp-keys-in-place[data-out] .sp-keys-in-place-board{opacity:1}
.sp-keys-in-place[data-out] .sp-keys-in-place-cap{translate:var(--x) var(--y);inset:var(--grow-y) var(--grow-x);background:var(--sp-tone);color:var(--sp-on-tone);box-shadow:0 1px 0 var(--sp-ink);transition:translate var(--sp-move) calc(var(--i)*110ms),inset var(--sp-move) calc(var(--i)*110ms),background-color 60ms calc(var(--i)*110ms),color 60ms calc(var(--i)*110ms),box-shadow 160ms;animation:sp-keys-in-place-press 420ms ease-in-out 820ms}
.sp-keys-in-place[data-out] .sp-keys-in-place-reach path{stroke-dashoffset:0;opacity:.85;transition:stroke-dashoffset 420ms var(--sp-out) calc(var(--i)*110ms + 260ms),opacity 60ms linear calc(var(--i)*110ms + 260ms)}
.sp-keys-in-place[data-out] .sp-keys-in-place-reach circle{opacity:1;transition:opacity 160ms calc(var(--i)*110ms + 220ms)}
@keyframes sp-keys-in-place-press{40%{scale:.86}}
@media (prefers-reduced-motion:reduce){.sp-keys-in-place .sp-keys-in-place-cap{transition:none;animation:none}.sp-keys-in-place[data-out] .sp-keys-in-place-cap{transition:none;animation:none}.sp-keys-in-place .sp-keys-in-place-reach path{transition:opacity 150ms}}
@media (forced-colors:active){.sp-keys-in-place[data-out] .sp-keys-in-place-cap{background:Highlight;color:HighlightText}}
`;

export interface KeysInPlaceProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The shortcut, key by key in the order you press them, as they stand on the board: `['Ctrl', 'Shift', 'K']`. */
  keys: readonly string[];
  /** The words before the shortcut. */
  before?: ReactNode;
  /** The words after it. */
  after?: ReactNode;
}

/** A shortcut in a sentence. Point at it and its keycaps fly to where they sit on a keyboard, with a line from the finger that reaches each one. */
export function KeysInPlace({ keys, before = 'Press', after = 'to search every order.', className, ...props }: KeysInPlaceProps) {
  const [out, setOut] = useState<{ x: number; y: number; gx: number; gy: number }[] | null>(null);
  const slots = useRef<(HTMLElement | null)[]>([]);
  const board = useRef<HTMLDivElement>(null);
  /** A click keeps them out, which is how a finger asks. */
  const [held, setHeld] = useState(false);

  /** Measured when it is asked for: where the sentence broke is anybody's guess until then. */
  const send = (): void => {
    const area = board.current?.getBoundingClientRect();
    if (!area || !board.current) return;
    // The board may be drawn smaller than its own size by a parent.
    const zoom = area.width / (board.current.offsetWidth || 1) || 1;
    const unit = area.width / WIDE;
    setOut(
      keys.map((key, index) => {
        const slot = slots.current[index]?.getBoundingClientRect();
        const spot = SPOTS.get(key);
        if (!slot || !spot) return { x: 0, y: 0, gx: 0, gy: 0 };
        return {
          x: (area.left + (spot.x + spot.width / 2) * unit - slot.left - slot.width / 2) / zoom,
          y: (area.top + (spot.y + 0.5) * unit * TALL - slot.top - slot.height / 2) / zoom,
          gx: (slot.width - spot.width * unit + 4 * zoom) / 2 / zoom,
          gy: (slot.height - unit * TALL + 4 * zoom) / 2 / zoom,
        };
      }),
    );
  };
  const bring = (): void => {
    if (!held) setOut(null);
  };

  const used = keys.map((key) => {
    const spot = SPOTS.get(key);
    const finger = fingerFor(key);
    const rest = finger ? SPOTS.get(finger[1]) : undefined;
    return { key, spot, finger, rest };
  });
  const says = used.map(({ key, finger }) => (finger ? `${finger[0]} on ${key}` : key)).join(', ');
  const middle = (spot: Spot): [number, number] => [(spot.x + spot.width / 2) * 10, (spot.y + 0.5) * 10 * TALL];

  return (
    <>
      <Style name="keys-in-place">{css}</Style>
      <div {...props} className={classes('sp sp-keys-in-place', className)} data-out={out ? '' : undefined}>
        <p className="sp-keys-in-place-text">
          {before}{' '}
          <button
            type="button"
            className="sp-keys-in-place-combo"
            aria-pressed={held}
            onPointerEnter={(event) => event.pointerType === 'mouse' && send()}
            onPointerLeave={bring}
            onFocus={(event) => event.currentTarget.matches(':focus-visible') && send()}
            onBlur={() => {
              setHeld(false);
              setOut(null);
            }}
            onClick={() => {
              setHeld(!held);
              if (held) setOut(null);
              else send();
            }}
          >
            {keys.map((key, index) => (
              <kbd key={key} className="sp-keys-in-place-slot" ref={(element) => void (slots.current[index] = element)}>
                <span>{key}</span>
                <span
                  className="sp-keys-in-place-cap"
                  style={vars({ '--i': index, '--x': `${out?.[index]?.x ?? 0}px`, '--y': `${out?.[index]?.y ?? 0}px`, '--grow-x': `${out?.[index]?.gx ?? 0}px`, '--grow-y': `${out?.[index]?.gy ?? 0}px` })}
                >
                  {key}
                </span>
              </kbd>
            ))}
            <span className="sp-sr">, show where these keys sit</span>
          </button>{' '}
          {after}
        </p>
        <div ref={board} className="sp-keys-in-place-board" aria-hidden="true">
          {[...SPOTS].map(([key, spot]) => (
            <span
              key={key}
              className="sp-keys-in-place-key"
              data-rest={used.some(({ finger }) => finger?.[1] === key) && !keys.includes(key) ? '' : undefined}
              data-used={keys.includes(key) || undefined}
              style={{ left: percent(spot.x), top: `${(spot.y / ROWS.length) * 100}%`, width: percent(spot.width) }}
            >
              <span>{key === 'Space' ? '' : key === 'AltGr' ? 'Alt' : key}</span>
            </span>
          ))}
          <svg className="sp-keys-in-place-reach" viewBox={`0 0 ${WIDE * 10} ${ROWS.length * 10 * TALL}`}>
            {used.map(({ key, spot, rest }, index) => {
              if (!spot || !rest) return null;
              const [x1, y1] = middle(rest);
              const [x2, y2] = middle(spot);
              return (
                <Fragment key={key}>
                  <path style={vars({ '--i': index })} pathLength="1" d={`M${x1} ${y1}Q${(x1 + x2) / 2 + (y2 - y1) * 0.3} ${(y1 + y2) / 2 - Math.abs(x2 - x1) * 0.3 - 3} ${x2} ${y2}`} />
                  <circle style={vars({ '--i': index })} cx={x1} cy={y1} r="2" />
                </Fragment>
              );
            })}
          </svg>
        </div>
        <p className="sp-keys-in-place-say" role="status">
          {out ? `${says.charAt(0).toUpperCase()}${says.slice(1)}.` : 'Point at the keys to see where they are.'}
        </p>
      </div>
    </>
  );
}
