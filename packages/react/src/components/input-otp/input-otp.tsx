'use client';

import { DirectionProvider } from '@base-ui/react/direction-provider';
import { OTPField as OTPFieldPrimitive } from '@base-ui/react/otp-field';
import { createContext, use, useEffect, useMemo, useRef, type ComponentProps } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({ character: 'Character {position} of {length}' });

interface InputOTPContextValue {
  length: number;
  mask: boolean;
  invalid: boolean;
  labels: typeof defaultLabels;
}

const InputOTPContext = createContext<InputOTPContextValue | null>(null);

function useInputOTP(): InputOTPContextValue {
  const context = use(InputOTPContext);
  if (!context) throw new Error('Input OTP parts need an <InputOTP> around them.');
  return context;
}

/**
 * Once the code is complete the cuts close: every cell slides towards the
 * middle by its share of them, and the ring goes with the cell it is on.
 */
function fuse(root: HTMLElement): void {
  const complete = root.hasAttribute('data-complete');
  for (const group of root.querySelectorAll<HTMLElement>('[data-slot="input-otp-group"]')) {
    const cells = [...group.querySelectorAll<HTMLElement>('[data-slot="input-otp-slot"]')];
    const cut = parseFloat(getComputedStyle(group).columnGap) || 0;
    group.style.setProperty('--snitt-fused', `${((cells.length - 1) * cut) / 2}px`);
    cells.forEach((cell, index) => {
      cell.style.translate = complete ? `${((cells.length - 1) / 2 - index) * cut}px 0px` : '';
    });
  }
  const ring = root.querySelector<HTMLElement>('[data-slot="glider"]');
  const active = root.querySelector<HTMLElement>('[data-slot="input-otp-slot"][data-active]');
  // The block takes the ring while you are on its last cell. Go back to change one, and the
  // ring returns to that cell, or nobody could see where they are.
  const last = [...root.querySelectorAll('[data-slot="input-otp-slot"]')].at(-1);
  root.toggleAttribute('data-fused', complete && (!active || active === last));
  if (ring && active) ring.style.translate = active.style.translate;
}

export interface InputOTPProps extends Omit<OTPFieldPrimitive.Root.Props, 'className'> {
  /** Called once every cell is filled, typed or pasted. */
  onComplete?: (value: string) => void;
  /**
   * The code was wrong. The cells turn red and shake once. Inside a `Field`,
   * set `invalid` on the field.
   * @default false
   */
  invalid?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

/**
 * A one-time code, one character to a cell. The cells are cut from one block
 * and close up into it again when the code is complete.
 */
function InputOTP({
  length,
  mask = false,
  invalid = false,
  labels: own,
  onComplete,
  onValueComplete,
  onValueChange,
  value: valueProp,
  defaultValue = '',
  className,
  children,
  ref,
  ...props
}: InputOTPProps) {
  const labels = useLabels('input-otp', defaultLabels, own);
  const root = useRef<HTMLDivElement | null>(null);
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue });
  const known = useRef(value);
  const context = useMemo(() => ({ length, mask, invalid, labels }), [length, mask, invalid, labels]);

  // A form reset puts back the starting code, as it does for a plain input.
  useEffect(() => {
    const form = root.current?.closest('form');
    if (!form) return;
    const reset = (): void => setValue(defaultValue);
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [defaultValue, setValue]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let wrong = element.hasAttribute('data-invalid');
    fuse(element);
    const watch = new MutationObserver(() => {
      fuse(element);
      const now = element.hasAttribute('data-invalid');
      if (now && !wrong) {
        motion(element, { translate: ['0px 0px', '-6px 0px', '5px 0px', '-3px 0px', '0px 0px'] }, { duration: 280 });
      }
      wrong = now;
    });
    watch.observe(element, { subtree: true, attributes: true, attributeFilter: ['data-complete', 'data-invalid', 'data-active'] });
    return () => watch.disconnect();
  }, []);

  return (
    <InputOTPContext value={context}>
      {/* A code is read left to right in every language. */}
      <DirectionProvider direction="ltr">
        <OTPFieldPrimitive.Root
          ref={mergeRefs(root, ref)}
          dir="ltr"
          data-slot="input-otp"
          length={length}
          mask={mask}
          value={value}
          onValueChange={(next, details) => {
            onValueChange?.(next, details);
            if (details.isCanceled) return;
            setValue(next);
            // Several characters at once, from the clipboard or a text message, land one after another.
            root.current?.style.setProperty('--snitt-step', next.length - known.current.length > 1 ? '25ms' : '0ms');
            known.current = next;
          }}
          onValueComplete={(value, details) => {
            onValueComplete?.(value, details);
            onComplete?.(value);
          }}
          className={cn('group/otp relative isolate flex w-fit max-w-full items-center gap-2', className)}
          {...(invalid ? { 'data-invalid': '' } : null)}
          {...props}
        >
          {children ?? (
            <InputOTPGroup>
              {Array.from({ length }, (_, index) => (
                <InputOTPSlot key={index} index={index} />
              ))}
            </InputOTPGroup>
          )}
          <Glider
            match="[data-active]"
            pace="quick"
            className="z-1 rounded-xl border-2 border-ring bg-transparent [transition:opacity_120ms,translate_var(--spring-move)] group-data-fused/otp:opacity-0! group-data-fused/otp:transition-none group-data-invalid/otp:border-destructive-edge motion-reduce:transition-none"
          />
        </OTPFieldPrimitive.Root>
      </DirectionProvider>
    </InputOTPContext>
  );
}

/** Cells that are cut from the same block. */
function InputOTPGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn(
        'relative isolate min-w-0 sn-cut-x',
        // Complete, one edge takes over from the edges of the cells, once the cuts have closed.
        'before:pointer-events-none before:absolute before:inset-y-0 before:inset-x-(--snitt-fused,0px) before:z-1 before:rounded-lg before:border before:border-input before:opacity-0 before:[transition:opacity_80ms]',
        'group-data-complete/otp:before:opacity-100 group-data-complete/otp:before:[transition:opacity_120ms_100ms]',
        'group-data-invalid/otp:before:border-destructive-edge',
        // And the focus ring opens from the last cell over the whole block.
        'after:pointer-events-none after:absolute after:inset-y-0 after:inset-x-(--snitt-fused,0px) after:z-2 after:rounded-lg after:border-2 after:border-ring after:opacity-0',
        'after:[clip-path:inset(0_0_0_calc(100%-2.5rem)_round_var(--radius))]',
        'group-data-fused/otp:focus-within:after:opacity-100 group-data-fused/otp:focus-within:after:[clip-path:inset(0_0_0_0_round_var(--radius))]',
        'group-data-fused/otp:focus-within:after:[transition:clip-path_var(--spring-settle)_80ms]',
        'group-data-invalid/otp:after:border-destructive-edge motion-reduce:after:[clip-path:none]!',
        className,
      )}
      {...props}
    />
  );
}

export interface InputOTPSlotProps extends Omit<OTPFieldPrimitive.Input.Props, 'className'> {
  /** Its place in the code, from 0. Used to name the cell for screen readers. */
  index: number;
  /** For the box of the cell. */
  className?: string;
}

/** One cell. */
function InputOTPSlot({ index, className, onFocus, onBlur, ...props }: InputOTPSlotProps) {
  const { length, mask, invalid, labels } = useInputOTP();
  const locale = useLocale();
  return (
    <OTPFieldPrimitive.Input
      data-slot="input-otp-input"
      // The first cell takes the field's own label.
      aria-label={index > 0 ? fillLabel(locale, labels.character, { position: index + 1, length }) : undefined}
      aria-invalid={invalid || undefined}
      className="absolute inset-0 size-full min-w-0 rounded-[inherit] bg-transparent text-center text-lg text-transparent caret-foreground selection:bg-transparent focus-visible:outline-none disabled:cursor-not-allowed forced-colors:text-[CanvasText]" // lint-ok: outline - the ring that travels between cells is the focus ring
      onFocus={(event) => {
        onFocus?.(event);
        event.currentTarget.parentElement?.setAttribute('data-active', '');
      }}
      onBlur={(event) => {
        onBlur?.(event);
        event.currentTarget.parentElement?.removeAttribute('data-active');
      }}
      render={(input, state) => (
        <span
          data-slot="input-otp-slot"
          data-filled={state.value ? '' : undefined}
          className={cn(
            'relative grid h-11 w-10 min-w-0 shrink place-items-center rounded-lg border border-input bg-card text-card-foreground',
            '[transition:border-radius_var(--spring-loose),translate_var(--spring-move),border-color_160ms,background-color_120ms] motion-reduce:transition-none',
            // The cell you are on comes loose.
            'group-not-data-complete/otp:data-active:rounded-xl',
            'group-data-invalid/otp:border-destructive-edge has-[input:disabled]:border-border has-[input:disabled]:bg-muted has-[input:disabled]:text-muted-foreground has-[input:read-only]:bg-muted',
            // Complete, the inner corners and edges go, and it reads as one block.
            'group-data-complete/otp:border-transparent! group-data-complete/otp:not-first:rounded-s-none group-data-complete/otp:not-last:rounded-e-none',
            className,
          )}
        >
          {/* A Field that is invalid has to reach every cell, not only the look of it. */}
          <input {...input} aria-invalid={state.valid === false || input['aria-invalid'] || undefined} />
          {state.value ? (
            <span
              key={state.value}
              aria-hidden="true"
              data-slot="input-otp-character"
              style={{ transitionDelay: `calc(var(--snitt-step, 0ms) * ${index})` }}
              className={cn(
                'pointer-events-none text-lg leading-none font-medium tabular-nums forced-colors:hidden',
                '[transition:scale_var(--spring-pop),translate_var(--spring-pop),opacity_100ms]',
                'starting:translate-y-1.5 starting:scale-75 starting:opacity-0 motion-reduce:starting:translate-y-0 motion-reduce:starting:scale-100',
              )}
            >
              {mask ? '•' : state.value}
            </span>
          ) : null}
        </span>
      )}
      {...props}
    />
  );
}

export interface InputOTPSeparatorProps extends Omit<ComponentProps<typeof OTPFieldPrimitive.Separator>, 'className'> {
  className?: string;
}

/** A short mark between two groups. */
function InputOTPSeparator({ className, ...props }: InputOTPSeparatorProps) {
  return (
    <OTPFieldPrimitive.Separator
      data-slot="input-otp-separator"
      className={cn('h-0.5 w-2 shrink-0 rounded-full bg-input forced-colors:bg-[CanvasText]', className)}
      {...props}
    />
  );
}

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
