'use client';

import { PasswordFieldPreview as PasswordFieldPrimitive } from '@base-ui/react/password-field';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useDebouncedValue } from '../../hooks/use-debounced-value.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

export type PasswordFieldSize = 'sm' | 'default' | 'lg';

const defaultLabels = { show: 'Show password', capsLock: 'Caps Lock', capsLockOn: 'Caps Lock is on' };

const sizes: Record<PasswordFieldSize, { group: string; toggle: string }> = {
  sm: { group: 'h-8 rounded-md', toggle: 'size-6 rounded-sm' },
  default: { group: 'h-9', toggle: 'size-7 rounded-md' },
  lg: { group: 'h-11 text-base', toggle: 'size-9 rounded-md' },
};

export interface PasswordFieldProps
  extends Omit<PasswordFieldPrimitive.Input.Props, 'className' | 'size'>,
    Pick<PasswordFieldPrimitive.Root.Props, 'revealed' | 'defaultRevealed' | 'onRevealedChange'> {
  /**
   * Height of the field.
   * @default 'default'
   */
  size?: PasswordFieldSize;
  /** Turns off the input and the button. */
  disabled?: boolean;
  /**
   * Says when Caps Lock is on while someone types.
   * @default true
   */
  capsLockHint?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
  /** For the box around the input and the button. */
  className?: string;
}

/** How far the written text reaches, so the wipe is not spent on empty space. */
function textWidth(input: HTMLInputElement): number {
  const style = getComputedStyle(input);
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return input.clientWidth;
  context.font = style.font;
  const letters = context.measureText(input.value).width;
  const dots = context.measureText('•'.repeat(input.value.length)).width * 1.25;
  return Math.min(input.clientWidth, Math.ceil(Math.max(letters, dots) + parseFloat(style.paddingInlineStart) + 4));
}

/**
 * The new text wipes in over the old one. The old look is a copy that only
 * lives for the length of the wipe; the real input is usable all along.
 */
function wipe(input: HTMLInputElement, ghost: HTMLInputElement): void {
  const width = input.offsetWidth;
  const reach = textWidth(input);
  const rtl = getComputedStyle(input).direction === 'rtl';
  const clip = (start: number, end: number): string => `inset(0px ${rtl ? start : end}px 0px ${rtl ? end : start}px)`;

  ghost.style.cssText = `position:absolute;pointer-events:none;margin:0;left:${input.offsetLeft}px;top:${input.offsetTop}px;width:${width}px;height:${input.offsetHeight}px`;
  input.after(ghost);
  const out = motion(ghost, { clipPath: [clip(0, 0), clip(reach, 0)] }, { duration: 180 });
  motion(input, { clipPath: [clip(0, width), clip(0, width - reach)] }, { duration: 180 });
  const remove = (): void => ghost.remove();
  if (out) {
    out.effect?.updateTiming({ fill: 'forwards' });
    out.finished.then(remove, remove);
  } else remove();
}

function copyOf(input: HTMLInputElement): HTMLInputElement {
  const ghost = input.cloneNode() as HTMLInputElement;
  for (const name of ['id', 'name', 'form', 'required', 'aria-describedby', 'aria-labelledby', 'data-slot']) {
    ghost.removeAttribute(name);
  }
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('data-ghost', '');
  ghost.tabIndex = -1;
  ghost.inert = true;
  return ghost;
}

/** A password with a button that shows it, and a note when Caps Lock is on. */
function PasswordField({
  size = 'default',
  capsLockHint = true,
  labels: own,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  disabled = false,
  id,
  className,
  onKeyDown,
  onKeyUp,
  onMouseDown,
  onBlur,
  ...props
}: PasswordFieldProps) {
  const labels = useLabels('password-field', defaultLabels, own);
  const [revealed, setRevealed] = useControllableState({ value: revealedProp, defaultValue: defaultRevealed });
  const [capsLock, setCapsLock] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const pending = useRef<HTMLInputElement>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useLayoutEffect(() => {
    const ghost = pending.current;
    pending.current = null;
    const input = group.current?.querySelector<HTMLInputElement>('input:not([data-ghost])');
    if (ghost && input) wipe(input, ghost);
  }, [revealed]);

  const checkCapsLock = (event: ReactKeyboardEvent | ReactMouseEvent): void => {
    if (!capsLockHint || typeof event.getModifierState !== 'function') return;
    const on = event.getModifierState('CapsLock');
    if (on === capsLock) return;
    setCapsLock(on);
    if (on) announce(labels.capsLockOn);
  };

  return (
    <PasswordFieldPrimitive.Root
      id={id}
      disabled={disabled}
      revealed={revealed}
      onRevealedChange={(next, details) => {
        onRevealedChange?.(next, details);
        if (details.isCanceled || next === revealed) return;
        group.current?.querySelector('input[data-ghost]')?.remove();
        const input = group.current?.querySelector('input');
        // Copied now, while it still looks the old way.
        pending.current = input?.value ? copyOf(input) : null;
        setRevealed(next);
      }}
    >
      <PasswordFieldPrimitive.Group
        ref={group}
        data-slot="password-field"
        className={cn(
          'relative flex w-full min-w-0 items-center pe-1 text-sm sn-well pointer-coarse:text-base',
          'has-[input:disabled]:cursor-not-allowed has-[input:disabled]:border-border has-[input:disabled]:bg-muted has-[input:disabled]:text-muted-foreground',
          // Only the input: every button and span counts as read-only to CSS.
          'has-[input:read-only:not(:disabled)]:bg-muted',
          sizes[size].group,
          className,
        )}
      >
        <PasswordFieldPrimitive.Input
          data-slot="password-field-input"
          className="h-full w-full min-w-0 flex-1 bg-transparent ps-3 pe-2 placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed" // lint-ok: outline - the well around it draws the ring
          spellCheck={false}
          autoCapitalize="none"
          onKeyDown={(event) => {
            onKeyDown?.(event);
            checkCapsLock(event);
          }}
          onKeyUp={(event) => {
            onKeyUp?.(event);
            checkCapsLock(event);
          }}
          onMouseDown={(event) => {
            onMouseDown?.(event);
            checkCapsLock(event);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            setCapsLock(false);
          }}
          {...props}
        />
        {capsLock ? (
          <span
            aria-hidden="true"
            data-slot="password-field-caps"
            className={cn(
              'me-1 shrink-0 rounded-sm border border-transparent bg-warning px-1.5 text-xs leading-5 font-medium whitespace-nowrap text-warning-foreground',
              'transition-[opacity,translate,clip-path] duration-150 [clip-path:inset(0)] starting:translate-x-2 starting:opacity-0 rtl:starting:-translate-x-2 motion-reduce:transition-opacity',
            )}
          >
            {labels.capsLock}
          </span>
        ) : null}
        <PasswordFieldPrimitive.Toggle
          data-slot="password-field-toggle"
          aria-label={labels.show}
          className={cn(
            'relative grid shrink-0 cursor-pointer place-items-center border border-transparent text-muted-foreground sn-press sn-focus-inset sn-target hover:bg-accent hover:text-accent-foreground',
            'disabled:cursor-not-allowed disabled:opacity-50',
            sizes[size].toggle,
          )}
        >
          <AnimatedIcon name="eye" active={revealed} />
        </PasswordFieldPrimitive.Toggle>
      </PasswordFieldPrimitive.Group>
    </PasswordFieldPrimitive.Root>
  );
}

const strengthLabels = { strength: 'Password strength', weak: 'Weak', fair: 'Fair', good: 'Good', strong: 'Strong' };

export type PasswordScore = 0 | 1 | 2 | 3 | 4;

const levels = [
  { word: undefined, fill: '', ink: '' },
  { word: 'weak', fill: 'bg-destructive-edge', ink: 'text-destructive-ink' },
  { word: 'fair', fill: 'bg-warning-edge', ink: 'text-warning-ink' },
  { word: 'good', fill: 'bg-success-edge', ink: 'text-success-ink' },
  { word: 'strong', fill: 'bg-success-edge', ink: 'text-success-ink' },
] as const;

export interface PasswordStrengthProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * How strong the password is, from 0 to 4, as your app judges it. 0 means
   * there is nothing to rate yet.
   */
  score: PasswordScore;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof strengthLabels>;
}

/** Four pieces that fill in order, and a word for the level. */
function PasswordStrength({ score, labels: own, className, ...props }: PasswordStrengthProps) {
  const labels = useLabels('password-field', strengthLabels, own);
  const level = Math.max(0, Math.min(4, Math.round(score)));
  const { word, fill, ink } = levels[level as PasswordScore];
  const text = word ? labels[word] : '';

  const [change, setChange] = useState({ from: level, to: level });
  if (change.to !== level) setChange({ from: change.to, to: level });

  // Said once the typing pauses, not on every key.
  const settled = useDebouncedValue(level, 700);
  const said = useRef(level);
  useEffect(() => {
    prepareAnnouncer();
  }, []);
  useEffect(() => {
    if (said.current === settled) return;
    said.current = settled;
    const key = levels[settled as PasswordScore].word;
    if (key) announce(`${labels.strength}: ${labels[key]}`);
  }, [settled, labels]);

  return (
    <div data-slot="password-strength" className={cn('flex w-full items-center gap-3', className)} {...props}>
      <div
        role="meter"
        aria-label={labels.strength}
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={level}
        aria-valuetext={text || '0'}
        className="flex-1 sn-cut-x [--cut-radius:2px]"
      >
        {[1, 2, 3, 4].map((segment) => {
          const on = segment <= level;
          return (
            <span
              key={segment}
              data-slot="password-strength-segment"
              data-filled={on ? '' : undefined}
              className="relative h-2 flex-1 overflow-hidden rounded-full bg-secondary forced-colors:border forced-colors:border-[CanvasText]"
            >
              <span
                // Filling runs along the bar one piece after the other. Emptying does not wait.
                style={{ transitionDelay: on ? `${Math.max(0, segment - 1 - change.from) * 45}ms` : '0ms' }}
                className={cn(
                  'absolute inset-0 origin-left scale-x-0 rtl:origin-right forced-color-adjust-none forced-colors:bg-[CanvasText]',
                  '[transition:scale_120ms_var(--ease-snap),background-color_200ms] motion-reduce:transition-[background-color]',
                  on && `scale-x-100 [transition:scale_var(--spring-move),background-color_200ms] motion-reduce:[transition:background-color_200ms]`,
                  fill || 'bg-input',
                )}
              />
            </span>
          );
        })}
      </div>
      <span
        aria-hidden="true"
        data-slot="password-strength-word"
        className={cn('flex h-5 min-w-12 justify-end text-xs leading-5 font-medium', ink)}
      >
        <Swap value={level} effect="fade">
          {text}
        </Swap>
      </span>
    </div>
  );
}

export { PasswordField, PasswordStrength };
