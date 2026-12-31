'use client';

import { useId, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { nearest } from '../../lib/gesture.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { toneEnd, toneInstruction, type ToneEnds, type ToneValue } from './tone.ts';

const defaultLabels = {
  same: 'As it is',
  little: 'A little {word}',
  much: 'Much {word}',
  between: '{low} or {high}',
};

export type TonePadLabels = typeof defaultLabels;

const MIDDLE: ToneValue = { x: 0, y: 0 };
/** The dot keeps this far from the edges, in hundredths, so there are always four pieces. */
const MARGIN = 14;
/** How far a pointer travels before a press on the pad becomes a drag. */
const SLOP = 3;

const place = (value: number): number => MARGIN + ((value + 1) / 2) * (100 - 2 * MARGIN);
const clamp = (value: number): number => Math.max(-1, Math.min(1, value));

/** Up is more, and the page counts down. */
const at = ({ x, y }: ToneValue): CSSProperties =>
  ({ '--snitt-tone-x': place(x), '--snitt-tone-y': place(-y) }) as CSSProperties;

export interface TonePadProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The ends of the sideways direction, as comparatives: `['More formal', 'Friendlier']`. */
  x: ToneEnds;
  /** The ends of the upright direction, lowest first: `['Shorter', 'Longer']`. */
  y: ToneEnds;
  /** Where the dot is when you keep it. Both numbers go from -1 to 1. */
  value?: ToneValue;
  /**
   * Where the dot starts.
   * @default { x: 0, y: 0 }
   */
  defaultValue?: ToneValue;
  /** Called at every stop the dot passes. */
  onValueChange?: (value: ToneValue) => void;
  /** Called when the dot is let go, or a key was pressed. Ask the model here. */
  onValueCommit?: (value: ToneValue) => void;
  /**
   * How many stops there are between the middle and each edge.
   * @default 2
   */
  steps?: number;
  /**
   * Turns the pad off.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<TonePadLabels>;
}

/** Two directions of tone in one square. The dot is where two cuts cross, and they go where it goes. */
function TonePad({
  x,
  y,
  value: controlled,
  defaultValue = MIDDLE,
  onValueChange,
  onValueCommit,
  steps = 2,
  disabled = false,
  labels: own,
  className,
  ...props
}: TonePadProps) {
  const labels = useLabels('tone-pad', defaultLabels, own);
  const locale = useLocale();
  const [value, setValue] = useControllableState<ToneValue>({ value: controlled, defaultValue, onChange: onValueChange });
  // Where the finger is, which is between two stops most of the time.
  const [held, setHeld] = useState<ToneValue | null>(null);
  const press = useRef<{ left: number; top: number; moving: boolean } | null>(null);
  /** The stop the finger passed last, and the one it began at. */
  const last = useRef(value);
  const began = useRef(value);
  const pad = useRef<HTMLDivElement>(null);
  const inputs = { x: useRef<HTMLInputElement>(null), y: useRef<HTMLInputElement>(null) };
  const id = useId();
  const stops = Array.from({ length: steps * 2 + 1 }, (_, index) => (index - steps) / steps);

  const move = (next: ToneValue): ToneValue => {
    const stop = { x: nearest(clamp(next.x), stops), y: nearest(clamp(next.y), stops) };
    setValue((current) => (current.x === stop.x && current.y === stop.y ? current : stop));
    last.current = stop;
    return stop;
  };

  const step = (axis: 'x' | 'y', by: number): void => {
    const next = move({ ...value, [axis]: value[axis] + by / steps });
    if (next[axis] !== value[axis]) onValueCommit?.(next);
  };

  const pointAt = (event: PointerEvent): ToneValue => {
    const box = pad.current!.getBoundingClientRect();
    const rtl = getComputedStyle(pad.current!).direction === 'rtl';
    const across = (((event.clientX - box.left) / box.width) * 100 - MARGIN) / (100 - 2 * MARGIN);
    const down = (((event.clientY - box.top) / box.height) * 100 - MARGIN) / (100 - 2 * MARGIN);
    return { x: clamp((across * 2 - 1) * (rtl ? -1 : 1)), y: clamp(1 - down * 2) };
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const moves: Record<string, ['x' | 'y', number]> = {
      ArrowRight: ['x', rtl],
      ArrowLeft: ['x', -rtl],
      ArrowUp: ['y', 1],
      ArrowDown: ['y', -1],
    };
    const found = moves[event.key];
    if (!found) return;
    event.preventDefault();
    // Focus follows the direction, so what is read out is what just changed.
    inputs[found[0]].current?.focus();
    step(...found);
  };

  const words = (axis: 'x' | 'y'): string => {
    const end = toneEnd(value[axis], axis === 'x' ? x : y);
    return end ? labels[end.amount].replace('{word}', end.word.toLocaleLowerCase(locale)) : labels.same;
  };

  const end = (axis: 'x' | 'y', side: 0 | 1, spot: string) => (
    // The sliders do this for the keyboard and for screen readers.
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      disabled={disabled}
      data-slot="tone-pad-end"
      data-on={(side ? value[axis] > 0 : value[axis] < 0) || undefined}
      onClick={() => step(axis, side ? 1 : -1)}
      className={cn(
        'sn-press sn-target relative max-h-full max-w-full cursor-pointer place-self-center rounded-md px-2 py-1 text-sm whitespace-nowrap text-muted-foreground not-disabled:hover:bg-accent not-disabled:hover:text-accent-foreground data-on:text-foreground disabled:cursor-not-allowed',
        // The sideways words stand upright, so the pad gets the room.
        axis === 'x' && 'px-1 py-2 [writing-mode:vertical-rl]',
        axis === 'x' && !side && 'ltr:rotate-180',
        axis === 'x' && side && 'rtl:rotate-180',
        spot,
      )}
    >
      {(axis === 'x' ? x : y)[side]}
    </button>
  );

  return (
    <div
      role="group"
      data-slot="tone-pad"
      data-disabled={disabled || undefined}
      className={cn(
        'grid w-full max-w-sm min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] gap-1 select-none data-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {end('y', 1, 'col-start-2 row-start-1')}
      {end('x', 0, 'col-start-1 row-start-2')}
      <div
        ref={pad}
        data-slot="tone-pad-area"
        data-grabbed={held ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        style={at(held ?? value)}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          inputs.x.current?.focus({ preventScroll: true });
          press.current = { left: event.clientX, top: event.clientY, moving: false };
          began.current = value;
          // It glides to a press, and only sticks to the finger once that moves.
          move(pointAt(event));
        }}
        onPointerMove={(event) => {
          const from = press.current;
          if (!from || (!from.moving && Math.hypot(event.clientX - from.left, event.clientY - from.top) < SLOP)) return;
          from.moving = true;
          const next = pointAt(event);
          setHeld(next);
          move(next);
        }}
        onLostPointerCapture={() => {
          if (!press.current) return;
          press.current = null;
          setHeld(null);
          // Asking a model costs something, so not for a dot that is back where it was.
          if (last.current.x !== began.current.x || last.current.y !== began.current.y) onValueCommit?.(last.current);
        }}
        className="group/pad snitt-tone-pad relative overflow-clip [overflow-clip-margin:0.75rem] col-start-2 row-start-2 aspect-square w-full cursor-pointer touch-none data-disabled:cursor-not-allowed data-grabbed:cursor-grabbing"
      >
        {['tl', 'tr', 'br', 'bl'].map((corner) => (
          <span
            key={corner}
            aria-hidden="true"
            data-corner={corner}
            className={cn(
              'snitt-tone-piece absolute inset-0 bg-block forced-colors:bg-[GrayText]',
              corner === 'bl' && 'ltr:bg-primary ltr:forced-colors:bg-[Highlight]',
              corner === 'br' && 'rtl:bg-primary rtl:forced-colors:bg-[Highlight]',
            )}
          />
        ))}
        {/* The stops only show while you are choosing one. */}
        <span aria-hidden="true" className="absolute inset-0 opacity-0 transition-opacity duration-150 group-active/pad:opacity-100 group-data-grabbed/pad:opacity-100 group-has-focus-visible/pad:opacity-100">
          {stops.flatMap((across) =>
            stops.map((up) => (
              <span
                key={`${across} ${up}`}
                className="absolute size-1 -translate-1/2 rounded-full bg-input rtl:translate-x-1/2"
                style={{ insetInlineStart: `${place(across)}%`, top: `${place(-up)}%` }}
              />
            )),
          )}
        </span>
        <span aria-hidden="true" className="snitt-tone-spot pointer-events-none absolute inset-0">
          <span
            data-slot="tone-pad-thumb"
            className={cn(
              'size-7 rounded-full border border-transparent bg-foreground shadow-[0_0_0_3px_var(--background)]',
              '[transition:scale_var(--spring-pop)] group-active/pad:scale-115 group-data-grabbed/pad:scale-115 motion-reduce:scale-100!',
              'group-has-focus-visible/pad:outline-2 group-has-focus-visible/pad:outline-offset-3 group-has-focus-visible/pad:outline-ring',
            )}
          />
        </span>
        {(['x', 'y'] as const).map((axis) => (
          <input
            key={axis}
            ref={inputs[axis]}
            id={`${id}${axis}`}
            type="range"
            min={-1}
            max={1}
            step={1 / steps}
            value={value[axis]}
            disabled={disabled}
            aria-label={labels.between.replace('{low}', (axis === 'x' ? x : y)[0]).replace('{high}', (axis === 'x' ? x : y)[1])}
            aria-valuetext={words(axis)}
            aria-orientation={axis === 'y' ? 'vertical' : undefined}
            onKeyDown={onKeyDown}
            onChange={(event) => {
              const next = move({ ...value, [axis]: Number(event.target.value) });
              onValueCommit?.(next);
            }}
            className="pointer-events-none absolute inset-1/4 size-1/2 opacity-0"
          />
        ))}
      </div>
      {end('x', 1, 'col-start-3 row-start-2')}
      {end('y', 0, 'col-start-2 row-start-3')}
    </div>
  );
}

export { toneInstruction, TonePad };
export type { ToneEnds, ToneValue } from './tone.ts';
