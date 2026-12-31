'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { CheckIcon, EraserIcon, Undo2Icon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { SegmentedControl, SegmentedControlItem, type SegmentedControlProps } from '../segmented-control/segmented-control.tsx';
import { Swap } from '../swap/swap.tsx';
import {
  SIGNATURE_FONT,
  signatureToSvg,
  strokePath,
  type Signature,
  type SignaturePoint,
  type SignatureStroke,
} from './signature.ts';

export type SignatureMode = 'draw' | 'type';

const defaultLabels = {
  pad: 'Signature',
  area: 'Drawing area. To sign without drawing, choose Type.',
  signed: 'Drawing area with your signature',
  hint: 'Sign here',
  name: 'Full name',
  namePlaceholder: 'Type your full name',
  modes: 'How to sign',
  draw: 'Draw',
  type: 'Type',
  undo: 'Undo stroke',
  clear: 'Clear',
  undone: 'Stroke removed',
  cleared: 'Signature cleared',
};

export type SignaturePadLabels = typeof defaultLabels;

interface SignaturePadContextValue {
  value: Signature | null;
  change: (next: Signature | null) => void;
  mode: SignatureMode;
  setMode: (mode: SignatureMode) => void;
  disabled: boolean;
  readOnly: boolean;
  drawing: RefObject<SVGSVGElement | null>;
  area: RefObject<HTMLDivElement | null>;
  undo: () => void;
  clear: () => void;
  labels: SignaturePadLabels;
}

const SignaturePadContext = createContext<SignaturePadContextValue | null>(null);

function useSignaturePad(): SignaturePadContextValue {
  const context = use(SignaturePadContext);
  if (!context) throw new Error('This part belongs inside <SignaturePad>.');
  return context;
}

const SVG = 'http://www.w3.org/2000/svg';

/** Unwrites a stroke from its end back to its start, on a copy that is already gone from the value. */
function retract(drawing: SVGSVGElement, stroke: SignatureStroke, id: string): void {
  const make = <Name extends keyof SVGElementTagNameMap>(name: Name, attributes: Record<string, string>): SVGElementTagNameMap[Name] => {
    const element = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  };
  const group = make('g', { 'data-ghost': '', 'aria-hidden': 'true' });
  const mask = make('mask', { id, maskUnits: 'userSpaceOnUse', x: '-50%', y: '-50%', width: '200%', height: '200%' });
  const line = make('path', {
    d: `M${stroke.map(([x, y]) => `${x} ${y}`).join('L')}${stroke.length === 1 ? 'h0.01' : ''}`,
    fill: 'none',
    stroke: 'white',
    'stroke-width': '12',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    pathLength: '1',
    'stroke-dasharray': '1 2',
  });
  mask.append(line);
  group.append(mask, make('path', { d: strokePath(stroke), mask: `url(#${id})` }));
  drawing.append(group);
  const animation = motion(line, { strokeDashoffset: ['0', '1'] }, { duration: 220, fill: 'forwards' });
  if (animation) animation.finished.finally(() => group.remove()).catch(() => undefined);
  else group.remove();
}

/** Wipes a copy of the ink away in the direction it was written. */
function wipe(drawing: SVGSVGElement): void {
  const ghost = drawing.cloneNode(true) as SVGSVGElement;
  ghost.setAttribute('data-ghost', '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.removeAttribute('role');
  drawing.parentElement?.append(ghost);
  const gone = getComputedStyle(drawing).direction === 'rtl' ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)';
  const animation = motion(ghost, { clipPath: ['inset(0% 0% 0% 0%)', gone], opacity: [1, 0.4] }, { duration: 260, fill: 'forwards' });
  if (animation) animation.finished.finally(() => ghost.remove()).catch(() => undefined);
  else ghost.remove();
}

export interface SignaturePadProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The signature, when you keep it. `null` is empty. */
  value?: Signature | null;
  /**
   * The signature at the start.
   * @default null
   */
  defaultValue?: Signature | null;
  /** Called after each stroke, undo, clear and typed letter. */
  onValueChange?: (value: Signature | null) => void;
  /** `draw` or `type`, when you keep it. */
  mode?: SignatureMode;
  /**
   * Which way of signing it starts with.
   * @default 'draw'
   */
  defaultMode?: SignatureMode;
  /** Called when the person switches between drawing and typing. */
  onModeChange?: (mode: SignatureMode) => void;
  /** The name a form submits the signature under, as an SVG document. */
  name?: string;
  /**
   * The form cannot be sent without a signature.
   * @default false
   */
  required?: boolean;
  /**
   * Nothing can be drawn or typed.
   * @default false
   */
  disabled?: boolean;
  /**
   * Shows the signature without letting it change.
   * @default false
   */
  readOnly?: boolean;
  /** Translations of the built-in texts. */
  labels?: Partial<SignaturePadLabels>;
}

/** Takes a signature, drawn with a pen, finger or mouse, or typed as a name. */
function SignaturePad({
  value: ownValue,
  defaultValue = null,
  onValueChange,
  mode: ownMode,
  defaultMode = defaultValue?.kind === 'typed' ? 'type' : 'draw',
  onModeChange,
  name,
  required = false,
  disabled = false,
  readOnly = false,
  labels: own,
  className,
  children,
  onKeyDown,
  ...props
}: SignaturePadProps) {
  const labels = useLabels('signature-pad', defaultLabels, own);
  const [value, setValue] = useControllableState<Signature | null>({ value: ownValue, defaultValue, onChange: onValueChange });
  const [mode, setOwnMode] = useControllableState<SignatureMode>({ value: ownMode, defaultValue: defaultMode, onChange: onModeChange });
  const drawing = useRef<SVGSVGElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const initial = useRef(defaultValue);
  // What was made the other way waits here, so switching back loses nothing.
  const other = useRef<Signature | null>(null);
  const maskId = useId();
  const count = useRef(0);
  const locked = disabled || readOnly;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const form = root.current?.closest('form');
    if (!form) return;
    const reset = (): void => {
      other.current = null;
      setValue(initial.current);
    };
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [setValue]);

  const undo = (): void => {
    if (locked || value?.kind !== 'drawn') return;
    const last = value.strokes.at(-1);
    if (!last) return;
    count.current += 1;
    if (drawing.current) retract(drawing.current, last, `${maskId}-${count.current}`);
    const strokes = value.strokes.slice(0, -1);
    setValue(strokes.length ? { ...value, strokes } : null);
    announce(labels.undone);
  };

  const clear = (): void => {
    if (locked || !value) return;
    if (value.kind === 'drawn' && drawing.current) wipe(drawing.current);
    other.current = null;
    setValue(null);
    announce(labels.cleared);
  };

  const context: SignaturePadContextValue = {
    value,
    change: setValue,
    mode,
    setMode: (next) => {
      if (next === mode || locked) return;
      const stash = other.current;
      other.current = value;
      setOwnMode(next);
      setValue(stash?.kind === (next === 'draw' ? 'drawn' : 'typed') ? stash : null);
    },
    disabled,
    readOnly,
    drawing,
    area,
    undo,
    clear,
    labels,
  };

  return (
    <SignaturePadContext value={context}>
      <div
        ref={root}
        role="group"
        aria-label={props['aria-labelledby'] ? undefined : labels.pad}
        data-slot="signature-pad"
        data-signed={value ? '' : undefined}
        data-disabled={disabled || undefined}
        data-readonly={readOnly || undefined}
        className={cn('relative grid w-full min-w-0 gap-2', className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          const typing = event.target instanceof HTMLInputElement;
          if (event.defaultPrevented || typing || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.key.toLowerCase() !== 'z') return;
          event.preventDefault();
          undo();
        }}
        {...props}
      >
        {children}
        {/* Carries the value to a form and to a Field around the pad. It hands focus on. */}
        <FieldPrimitive.Control
          name={name}
          value={value ? signatureToSvg(value) : ''}
          required={required}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          data-slot="signature-pad-value"
          className="pointer-events-none absolute bottom-0 size-px opacity-0 inset-s-1/2"
          onChange={() => undefined}
          onFocus={() => root.current?.querySelector<HTMLElement>('input:not([aria-hidden]), button:not(:disabled)')?.focus()}
        />
      </div>
    </SignaturePadContext>
  );
}

interface Pen {
  id: number;
  points: SignaturePoint[];
  time: number;
  width: number;
  height: number;
}

export interface SignaturePadAreaProps extends Omit<ComponentProps<'div'>, 'children'> {}

/** Where the signature goes: a surface to draw on, or a box for the typed name. */
function SignaturePadArea({ className, ...props }: SignaturePadAreaProps) {
  const { value, change, mode, disabled, readOnly, drawing, area, labels } = useSignaturePad();
  const live = useRef<SVGPathElement>(null);
  const pen = useRef<Pen | null>(null);
  const sawPen = useRef(false);
  const [inking, setInking] = useState(false);
  const locked = disabled || readOnly;
  const drawn = value?.kind === 'drawn' ? value : undefined;
  const typed = value?.kind === 'typed' ? value.text : '';
  const signed = Boolean(value) || inking;

  const pointAt = (event: PointerEvent, last: SignaturePoint | undefined, time: number): SignaturePoint | undefined => {
    const matrix = drawing.current?.getScreenCTM()?.inverse();
    if (!matrix) return undefined;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    const distance = last ? Math.hypot(x - last[0], y - last[1]) : 0;
    if (last && distance < 1.2) return undefined;
    // A pen says how hard it presses. A finger or mouse gets thinner the faster it moves.
    const wanted =
      event.pointerType === 'pen' && event.pressure > 0
        ? 1 + event.pressure * 3.4
        : 3.6 - Math.min(2, distance / Math.max(1, event.timeStamp - time)) * 0.9;
    const width = last ? last[2] * 0.7 + wanted * 0.3 : event.pointerType === 'pen' ? wanted : 2.8;
    const round = (number: number): number => Math.round(number * 10) / 10;
    return [round(x), round(y), round(width)];
  };

  const down = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (locked || pen.current || event.button !== 0 || !drawing.current) return;
    // Once a pen has been used, a resting palm is not a second pen.
    if (event.pointerType === 'pen') sawPen.current = true;
    else if (event.pointerType === 'touch' && sawPen.current) return;
    const point = pointAt(event.nativeEvent, undefined, event.timeStamp);
    if (!point) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = drawn ?? { width: drawing.current.clientWidth, height: drawing.current.clientHeight };
    pen.current = { id: event.pointerId, points: [point], time: event.timeStamp, width: box.width, height: box.height };
    live.current?.setAttribute('d', strokePath(pen.current.points));
    setInking(true);
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const state = pen.current;
    if (!state || state.id !== event.pointerId) return;
    const native = event.nativeEvent;
    // Browsers bundle the moves of a fast pen. All of them make the curve.
    const all = native.getCoalescedEvents?.() ?? [];
    for (const step of all.length ? all : [native]) {
      const point = pointAt(step, state.points.at(-1), state.time);
      if (!point) continue;
      state.points.push(point);
      state.time = step.timeStamp;
    }
    live.current?.setAttribute('d', strokePath(state.points));
  };

  const up = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const state = pen.current;
    if (!state || state.id !== event.pointerId) return;
    pen.current = null;
    live.current?.setAttribute('d', '');
    setInking(false);
    change({ kind: 'drawn', width: state.width, height: state.height, strokes: [...(drawn?.strokes ?? []), state.points] });
  };

  return (
    <div
      ref={area}
      data-slot="signature-pad-area"
      data-mode={mode}
      className={cn(
        'relative isolate h-40 w-full min-w-0 overflow-hidden rounded-lg sn-well in-data-invalid:border-destructive-edge',
        mode === 'draw' && !locked && 'cursor-crosshair touch-none select-none',
        className,
      )}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      {...(mode === 'draw' ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } : null)}
      {...props}
    >
      <div aria-hidden="true" data-slot="signature-pad-line" className="pointer-events-none absolute inset-x-4 bottom-[30%] -z-1">
        <span className={cn('absolute bottom-1.5 block size-4 inset-s-0', signed ? 'text-success-ink' : 'text-muted-foreground')}>
          <Swap value={signed} effect="pop">
            {signed ? <CheckIcon className="size-4" /> : <XIcon className="size-4" />}
          </Swap>
        </span>
        <span className="block border-b border-border" />
        <span className={cn('absolute top-2 inset-x-0 text-center text-sm text-muted-foreground transition-opacity duration-150', signed && 'opacity-0')}>
          {mode === 'draw' ? labels.hint : null}
        </span>
      </div>
      {mode === 'draw' ? (
        <svg
          ref={drawing}
          role="img"
          aria-label={value ? labels.signed : labels.area}
          data-slot="signature-pad-drawing"
          viewBox={drawn ? `0 0 ${drawn.width} ${drawn.height}` : undefined}
          className="absolute inset-0 size-full fill-foreground"
        >
          {drawn?.strokes.map((stroke, index) => (
            <path key={index} d={strokePath(stroke)} />
          ))}
          <path ref={live} />
        </svg>
      ) : (
        <input
          type="text"
          aria-label={labels.name}
          placeholder={labels.namePlaceholder}
          value={typed}
          disabled={disabled}
          readOnly={readOnly}
          autoComplete="name"
          autoCapitalize="words"
          spellCheck={false}
          dir="auto"
          data-slot="signature-pad-name"
          className="absolute inset-x-10 bottom-[30%] h-12 min-w-0 bg-transparent text-center text-3xl text-foreground transition-opacity duration-150 placeholder:font-sans placeholder:text-sm placeholder:text-muted-foreground focus-visible:outline-none starting:opacity-0" // lint-ok: outline - the well around it draws the ring
          style={{ fontFamily: SIGNATURE_FONT, fontSize: typed.length > 16 ? '1.25rem' : undefined }}
          onChange={(event) => {
            const text = event.target.value;
            const box = area.current;
            change(text.trim() && box ? { kind: 'typed', text, width: box.clientWidth, height: box.clientHeight } : null);
          }}
        />
      )}
    </div>
  );
}

/** The row under the area. */
function SignaturePadToolbar({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="signature-pad-toolbar" className={cn('flex min-w-0 flex-wrap items-center justify-end gap-1', className)} {...props} />;
}

export interface SignaturePadModesProps extends Omit<SegmentedControlProps, 'value' | 'defaultValue' | 'onValueChange' | 'children'> {}

/** Switches between drawing and typing the name. Typing is the way in for people who cannot draw. */
function SignaturePadModes({ className, ...props }: SignaturePadModesProps) {
  const { mode, setMode, disabled, readOnly, labels } = useSignaturePad();
  return (
    // A field of its own, or the choice would become the value of a Field around the pad.
    <FieldPrimitive.Root data-slot="signature-pad-modes" className="me-auto min-w-0">
      <SegmentedControl
        size="sm"
        aria-label={labels.modes}
        value={mode}
        onValueChange={(next) => setMode(next as SignatureMode)}
        disabled={disabled}
        readOnly={readOnly}
        className={className}
        {...props}
      >
        <SegmentedControlItem value="draw">{labels.draw}</SegmentedControlItem>
        <SegmentedControlItem value="type">{labels.type}</SegmentedControlItem>
      </SegmentedControl>
    </FieldPrimitive.Root>
  );
}

export interface SignaturePadUndoProps extends ButtonProps {
  className?: string;
}

/** Takes back the last stroke. */
function SignaturePadUndo({ className, onClick, children, ...props }: SignaturePadUndoProps) {
  const { value, undo, disabled, readOnly, labels } = useSignaturePad();
  return (
    <Button
      data-slot="signature-pad-undo"
      variant="ghost"
      size="icon-sm"
      aria-label={labels.undo}
      disabled={disabled || readOnly || value?.kind !== 'drawn'}
      // Focus stays here when the last stroke is gone.
      focusableWhenDisabled
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) undo();
      }}
      {...props}
    >
      {children ?? <Undo2Icon aria-hidden="true" className="rtl:-scale-x-100" />}
    </Button>
  );
}

export interface SignaturePadClearProps extends ButtonProps {
  className?: string;
}

/** Empties the pad. */
function SignaturePadClear({ className, onClick, children, ...props }: SignaturePadClearProps) {
  const { value, clear, disabled, readOnly, labels } = useSignaturePad();
  return (
    <Button
      data-slot="signature-pad-clear"
      variant="ghost"
      size="sm"
      disabled={disabled || readOnly || !value}
      focusableWhenDisabled
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) clear();
      }}
      {...props}
    >
      {children ?? (
        <>
          <EraserIcon aria-hidden="true" />
          {labels.clear}
        </>
      )}
    </Button>
  );
}

export { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadModes, SignaturePadToolbar, SignaturePadUndo };
export {
  SIGNATURE_FONT,
  signatureToPng,
  signatureToSvg,
  strokePath,
  type Signature,
  type SignatureImageOptions,
  type SignaturePoint,
  type SignatureStroke,
} from './signature.ts';
