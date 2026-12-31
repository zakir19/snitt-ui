'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva } from 'class-variance-authority';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

export type HoldButtonVariant = 'destructive' | 'default' | 'neutral';
export type HoldButtonSize = 'sm' | 'default' | 'lg';

/** Let go sooner than this and it was a tap, which starts the two-press way. */
const TAP = 300;
/** How long a first tap waits for the second. */
const ARMED = 4000;

// `--cap` is the width of the end piece that comes loose. The padding leaves it
// room, so the label never has to shrink and the button never changes width.
const holdButtonVariants = cva(
  [
    'sn-focus sn-target group/hold relative isolate inline-grid max-w-full shrink-0 cursor-pointer touch-manipulation place-items-center rounded-lg px-[calc(var(--cap)/2+0.75rem)] font-medium select-none [-webkit-touch-callout:none]',
    '[transition:scale_var(--spring-pop)] active:not-data-[phase=done]:scale-[0.98] motion-reduce:active:scale-100',
    'disabled:cursor-not-allowed disabled:opacity-50 data-[phase=done]:cursor-default',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      size: {
        sm: 'h-8 text-sm [--cap:calc(var(--spacing)*8)]',
        default: 'h-9 text-sm [--cap:calc(var(--spacing)*9)]',
        lg: 'h-11 text-base [--cap:calc(var(--spacing)*11)]',
      } satisfies Record<HoldButtonSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

/** `text` sits on the button, not on the block: the label is beside the block, not inside it. */
const TONES: Record<HoldButtonVariant, { text: string; block: string; ink: string }> = {
  destructive: { text: 'text-destructive-ink', block: 'bg-block', ink: 'bg-destructive text-destructive-foreground' },
  default: { text: 'text-primary-ink', block: 'bg-block', ink: 'bg-primary text-primary-foreground' },
  neutral: { text: 'text-secondary-foreground', block: 'bg-block', ink: 'bg-foreground text-background' },
};

const defaultLabels = { again: 'Press again', done: 'Done', hint: 'Press and hold, or press twice, to confirm.' };

export type HoldButtonPhase = 'idle' | 'holding' | 'armed' | 'done';

export interface HoldButtonProps extends Omit<ButtonPrimitive.Props, 'className'> {
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
  /** Runs once, when the hold is complete or the button is pressed a second time. */
  onConfirm?: () => void;
  /**
   * How long it has to be held, in milliseconds.
   * @default 1500
   */
  duration?: number;
  /**
   * How long the result stays before the button is ready again, in
   * milliseconds. `null` keeps the result.
   * @default 2400
   */
  resetAfter?: number | null;
  /** What it says afterwards, such as “Order deleted”. */
  doneLabel?: string;
  /** What it says after one short press, such as “Press again to delete”. */
  againLabel?: string;
  /**
   * `destructive` for deleting, `default` for the main action, `neutral` for
   * anything else.
   * @default 'destructive'
   */
  variant?: HoldButtonVariant;
  /**
   * Height of the button.
   * @default 'default'
   */
  size?: HoldButtonSize;
  className?: string;
}

/**
 * Confirms by being held. A blade crosses it while you hold; at the end the
 * ink gathers into an end piece that comes loose with a tick. A short press
 * asks for a second one, for people who cannot hold.
 */
function HoldButton({
  onConfirm,
  duration = 1500,
  resetAfter = 2400,
  doneLabel,
  againLabel,
  labels: ownLabels,
  variant = 'destructive',
  size = 'default',
  disabled,
  className,
  children,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  onClick,
  onContextMenu,
  'aria-describedby': describedBy,
  ...props
}: HoldButtonProps) {
  const labels = useLabels('hold-button', defaultLabels, ownLabels);
  const [phase, setPhase] = useState<HoldButtonPhase>('idle');
  const hintId = useId();
  const press = useRef<{ at: number; wasArmed: boolean } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const restTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tone = TONES[variant];
  const again = againLabel ?? labels.again;
  const done = doneLabel ?? labels.done;

  useEffect(() => {
    prepareAnnouncer();
    return () => {
      clearTimeout(holdTimer.current);
      clearTimeout(restTimer.current);
    };
  }, []);

  // A button that is turned off halfway gets no more events, so the hold has to be dropped here.
  useEffect(() => {
    if (!disabled || !press.current) return;
    press.current = null;
    clearTimeout(holdTimer.current);
    setPhase('idle');
  }, [disabled]);

  const confirm = (): void => {
    clearTimeout(holdTimer.current);
    clearTimeout(restTimer.current);
    press.current = null;
    setPhase('done');
    announce(done);
    onConfirm?.();
    if (resetAfter !== null) restTimer.current = setTimeout(() => setPhase('idle'), resetAfter);
  };

  const arm = (): void => {
    clearTimeout(restTimer.current);
    setPhase('armed');
    announce(again);
    restTimer.current = setTimeout(() => setPhase('idle'), ARMED);
  };

  const start = (): void => {
    if (disabled || phase === 'done' || press.current) return;
    clearTimeout(restTimer.current);
    press.current = { at: performance.now(), wasArmed: phase === 'armed' };
    setPhase('holding');
    holdTimer.current = setTimeout(confirm, duration);
  };

  /** `meant` is false when the finger slid off or the browser took the press away. */
  const release = (meant: boolean): void => {
    const state = press.current;
    if (!state) return;
    press.current = null;
    clearTimeout(holdTimer.current);
    if (meant && performance.now() - state.at < TAP) {
      if (state.wasArmed) confirm();
      else arm();
    } else setPhase('idle');
  };

  const holding = phase === 'holding';
  const finished = phase === 'done';
  const label: ReactNode = finished ? done : phase === 'armed' ? again : children;
  // The label makes room for the end piece by moving half its width over.
  const content = (
    <span
      className={cn(
        'col-start-1 row-start-1 flex min-w-0 items-center justify-center gap-2 [transition:translate_var(--spring-move)] motion-reduce:transition-none',
        finished && '-translate-x-[calc(var(--cap)/2+1px)] rtl:translate-x-[calc(var(--cap)/2+1px)]',
      )}
    >
      <Swap value={finished ? 'done' : phase === 'armed' ? 'armed' : 'ready'} className="min-w-0 gap-2">
        {label}
      </Swap>
    </span>
  );

  return (
    <ButtonPrimitive
      data-slot="hold-button"
      data-phase={phase}
      data-variant={variant}
      disabled={disabled}
      aria-describedby={describedBy ? `${describedBy} ${hintId}` : hintId}
      className={cn(holdButtonVariants({ size }), tone.text, className)}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event as never);
        if (event.button === 0 && event.isPrimary && !event.defaultPrevented) start();
      }}
      onPointerUp={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerUp?.(event as never);
        release(true);
      }}
      onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerLeave?.(event as never);
        release(false);
      }}
      onPointerCancel={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerCancel?.(event as never);
        release(false);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event as never);
        if (event.key === 'Escape') release(false);
        if ((event.key !== ' ' && event.key !== 'Enter') || isComposing(event)) return;
        // Otherwise the browser would click at once, and again for every repeat.
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyUp?.(event as never);
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        release(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        release(false);
      }}
      onClick={(event) => {
        onClick?.(event);
        // A click with no pointer or key behind it comes from a screen reader or voice control.
        if (event.detail !== 0 || event.defaultPrevented || phase === 'done' || press.current) return;
        if (phase === 'armed') confirm();
        else arm();
      }}
      onContextMenu={(event) => {
        onContextMenu?.(event);
        // A long press on a touch screen would otherwise open a menu halfway through.
        event.preventDefault();
      }}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="hold-button-block"
        className={cn(
          'absolute inset-0 -z-1 rounded-[inherit] border border-transparent [clip-path:inset(0_0_0_0_round_var(--radius))] [transition:clip-path_var(--spring-move)] motion-reduce:transition-none',
          tone.block,
          finished &&
            '[clip-path:inset(0_calc(var(--cap)+var(--cut,2px))_0_0_round_var(--radius)_var(--cut-radius,3px)_var(--cut-radius,3px)_var(--radius))] rtl:[clip-path:inset(0_0_0_calc(var(--cap)+var(--cut,2px))_round_var(--cut-radius,3px)_var(--radius)_var(--radius)_var(--cut-radius,3px))]',
        )}
      />
      {/* Every label takes its room, so changing between them never moves the button. */}
      {[children, again, done].map((text, index) => (
        <span key={index} aria-hidden="true" className="invisible col-start-1 row-start-1 flex items-center gap-2 whitespace-nowrap">
          {text}
        </span>
      ))}
      <span data-slot="hold-button-label" className="col-start-1 row-start-1 grid whitespace-nowrap">
        {content}
      </span>
      {/* The ink: the same label in the strong colours, shown as far as the hold has come. */}
      <span
        aria-hidden="true"
        inert
        data-slot="hold-button-fill"
        style={holding ? { transitionDuration: `${duration}ms` } : undefined}
        className={cn(
          'pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] whitespace-nowrap forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]',
          tone.ink,
          '[clip-path:inset(0_100%_0_0)] [transition:clip-path_200ms_var(--ease-snap)] rtl:[clip-path:inset(0_0_0_100%)]',
          // With less motion the ink does not run back. While held it still shows how far you are.
          'motion-reduce:[transition:clip-path_0s]',
          holding && '[clip-path:inset(0_0_0_0)] ease-linear! rtl:[clip-path:inset(0_0_0_0)]',
          finished &&
            '[clip-path:inset(0_0_0_calc(100%-var(--cap))_round_calc(var(--radius)*2))] [transition:clip-path_var(--spring-loose)] rtl:[clip-path:inset(0_calc(100%-var(--cap))_0_0_round_calc(var(--radius)*2))] motion-reduce:transition-none',
        )}
      >
        <span className={cn('col-start-1 row-start-1 flex items-center gap-2 transition-opacity duration-100', finished && 'opacity-0')}>
          {finished ? children : label}
        </span>
        <span
          className={cn(
            'absolute inset-y-0 inset-e-0 grid w-(--cap) scale-75 place-items-center opacity-0 [transition:opacity_100ms,scale_var(--spring-loose)] motion-reduce:scale-100',
            finished && 'scale-100 opacity-100 delay-75',
          )}
        >
          <AnimatedIcon name="check" active={finished} />
        </span>
      </span>
      {/* The blade: the front edge of the ink, standing a little proud of the block. It
          runs on the same clip and the same time as the ink, so the two never part. */}
      <span
        aria-hidden="true"
        data-slot="hold-button-blade"
        style={holding ? { transitionDuration: `${duration}ms, 0ms` } : undefined}
        className={cn(
          'pointer-events-none absolute inset-x-0 -inset-y-1 bg-foreground opacity-0 [clip-path:inset(0_calc(100%-2px)_0_0_round_1px)] [transition:clip-path_200ms_var(--ease-snap),opacity_100ms_ease_120ms] rtl:[clip-path:inset(0_0_0_calc(100%-2px)_round_1px)] motion-reduce:[transition:clip-path_0s,opacity_0s]',
          holding &&
            'opacity-100 [clip-path:inset(0_-2px_0_100%_round_1px)] ease-linear! rtl:[clip-path:inset(0_100%_0_-2px_round_1px)]',
          // Done, it fades where it arrived. Running back would cross the piece that is coming loose.
          finished &&
            '[clip-path:inset(0_-2px_0_100%_round_1px)] [transition:opacity_80ms] rtl:[clip-path:inset(0_100%_0_-2px_round_1px)]',
        )}
      />
      {/* Hidden from the tree so it is not part of the name. A description still reads it. */}
      <span id={hintId} aria-hidden="true" className="sr-only">
        {labels.hint}
      </span>
    </ButtonPrimitive>
  );
}

export { HoldButton };
