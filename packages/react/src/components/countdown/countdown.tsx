'use client';

import { createContext, Fragment, use, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ComponentProps } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { listFormat, numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Swap } from '../swap/swap.tsx';

export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';
export type CountdownSize = 'sm' | 'default' | 'lg';

const defaultLabels = defineLabels({
  timeLeft: 'Time left',
  done: 'Time is up',
  left: '{time} left',
  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
  reset: 'Reset',
});

const LENGTH: Record<CountdownUnit, number> = { days: 86_400, hours: 3600, minutes: 60, seconds: 1 };
const SINGLE = { days: 'day', hours: 'hour', minutes: 'minute', seconds: 'second' } as const;
/** The seconds left that are worth interrupting someone for. */
const MILESTONES = [600, 60, 10];

/** “2 days, 3 hours and 5 seconds”, leaving out what is zero. */
function spoken(seconds: number, locale: string): string {
  let rest = seconds;
  const words: string[] = [];
  for (const unit of ['days', 'hours', 'minutes', 'seconds'] as const) {
    const count = Math.floor(rest / LENGTH[unit]);
    rest -= count * LENGTH[unit];
    if (count || (unit === 'seconds' && !words.length)) {
      words.push(numberFormat(locale, { style: 'unit', unit: SINGLE[unit], unitDisplay: 'long' }).format(count));
    }
  }
  return listFormat(locale).format(words);
}

/**
 * Says the few moments that matter, not every second. `of` is what is being
 * counted: a new target is not time passing, so it says nothing.
 */
function useMilestones(seconds: number | undefined, of: number | undefined, done: string, left: string): void {
  const locale = useLocale();
  const last = useRef({ seconds, of });
  useEffect(() => {
    prepareAnnouncer();
  }, []);
  useEffect(() => {
    const { seconds: before, of: counted } = last.current;
    last.current = { seconds, of };
    if (counted !== of || before === undefined || seconds === undefined || seconds >= before) return;
    if (seconds === 0) return announce(done, 'assertive');
    // A tab that slept may have passed several, and be well past the latest one.
    const passed = MILESTONES.findLast((mark) => before > mark && seconds <= mark);
    if (passed) announce(fillLabel(locale, left, { time: spoken(passed - seconds > 1 ? seconds : passed, locale) }));
  }, [seconds, of, done, left, locale]);
}

/** Milliseconds until `end`, read from the clock at every whole second, so it cannot drift. */
function useRemaining(end: number | null, onTick: (left: number) => void): void {
  const tick = useEffectEvent(onTick);
  useEffect(() => {
    if (end === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const run = (): void => {
      clearTimeout(timer);
      const left = Math.max(0, end - Date.now());
      tick(left);
      if (left > 0) timer = setTimeout(run, left % 1000 || 1000);
    };
    run();
    // Timers are slowed in a hidden tab, so read the clock again on return.
    document.addEventListener('visibilitychange', run);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', run);
    };
  }, [end]);
}

export interface CountdownProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The moment to count to, as ISO text with a time zone (`2026-12-31T23:00:00Z`) or as milliseconds. */
  to: string | number;
  /** Holds “now” still, for tests and screenshots. */
  now?: string | number;
  /**
   * The units to show. The first one holds everything above it, so without days
   * the hours can pass 24.
   * @default ['days', 'hours', 'minutes', 'seconds']
   */
  units?: readonly CountdownUnit[];
  /**
   * Size of the digits.
   * @default 'default'
   */
  size?: CountdownSize;
  /** Called once when the moment arrives. */
  onComplete?: () => void;
}

const ALL_UNITS: readonly CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds'];

const moment = (value: string | number): number => {
  const at = typeof value === 'number' ? value : Date.parse(value);
  if (Number.isNaN(at)) {
    throw new Error(`"${value}" is not a moment. Write it like "2026-12-31T23:00:00Z", or pass milliseconds.`);
  }
  return at;
};

const tileSize: Record<CountdownSize, string> = {
  sm: 'min-w-14 px-2 py-1.5 text-lg',
  default: 'min-w-18 px-3 py-2.5 text-3xl',
  lg: 'min-w-20 px-3 py-4 text-5xl',
};

/** The time until a moment, in blocks cut from one another. */
function Countdown({
  to,
  now,
  units = ALL_UNITS,
  size = 'default',
  onComplete,
  className,
  'aria-label': ariaLabel,
  ...props
}: CountdownProps) {
  const locale = useLocale();
  const labels = useLabels('countdown', defaultLabels);
  const hydrated = useHydrated();
  const end = moment(to);
  const fixed = now === undefined ? undefined : moment(now);
  // What is left, and of which moment: a changed `to` must not look like time passing.
  const [live, setLive] = useState<{ end: number; left: number }>();
  useRemaining(fixed === undefined ? end : null, (left) => setLive({ end, left }));

  const left = fixed === undefined ? (hydrated ? live?.left : undefined) : Math.max(0, end - fixed);
  const seconds = left === undefined ? undefined : Math.ceil(left / 1000);
  const done = seconds === 0;
  useMilestones(seconds, fixed === undefined ? live?.end : end, labels.done, labels.left);

  const completed = useEffectEvent(() => onComplete?.());
  const counted = useRef(false);
  useEffect(() => {
    if (!done) counted.current = false;
    else if (!counted.current) {
      counted.current = true;
      completed();
    }
  }, [done]);

  let rest = seconds ?? 0;
  return (
    <div
      data-slot="countdown"
      data-done={done || undefined}
      role="timer"
      aria-label={ariaLabel ?? labels.timeLeft}
      className={cn('w-fit max-w-full', className)}
      {...props}
    >
      <span className="sr-only">{seconds === undefined ? '' : done ? labels.done : spoken(seconds, locale)}</span>
      <div aria-hidden="true" className="sn-cut-x">
        {units.map((unit) => {
          const count = Math.floor(rest / LENGTH[unit]);
          rest -= count * LENGTH[unit];
          const name = numberFormat(locale, { style: 'unit', unit: SINGLE[unit], unitDisplay: 'long' })
            .formatToParts(count)
            .find((part) => part.type === 'unit')?.value;
          return (
            <div
              key={unit}
              data-slot="countdown-unit"
              className={cn(
                'flex min-w-0 flex-col items-center rounded-lg border border-transparent bg-block text-secondary-foreground',
                '[transition:border-radius_var(--spring-loose),background-color_200ms_ease] motion-reduce:[transition:background-color_200ms_ease]',
                done && 'sn-loose bg-success text-success-foreground',
                tileSize[size],
              )}
            >
              <span className="leading-none font-semibold tabular-nums">
                {seconds === undefined ? (
                  '––'
                ) : unit === 'seconds' ? (
                  // Seconds change too often to roll: it would never be still.
                  numberFormat(locale, { minimumIntegerDigits: 2 }).format(count)
                ) : (
                  <NumberTicker value={count} format={{ minimumIntegerDigits: 2 }} />
                )}
              </span>
              <span className={cn('mt-1.5 max-w-full truncate text-xs leading-4', !done && 'text-muted-foreground')}>
                {name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface TimerState {
  duration: number;
  /** Milliseconds left. */
  left: number;
  running: boolean;
  toggle: () => void;
  reset: () => void;
  labels: typeof defaultLabels;
}

const TimerContext = createContext<TimerState | null>(null);

function useTimer(): TimerState {
  const timer = use(TimerContext);
  if (!timer) throw new Error('Put this part inside <Timer>.');
  return timer;
}

export interface TimerProps extends ComponentProps<'div'> {
  /** How long it runs, in seconds. Changing it resets the timer. */
  duration: number;
  /** Whether it is running. */
  running?: boolean;
  /**
   * Whether it starts running when you do not control it.
   * @default false
   */
  defaultRunning?: boolean;
  /** Called when it starts, pauses or runs out. */
  onRunningChange?: (running: boolean) => void;
  /** Called when it reaches zero. */
  onComplete?: () => void;
  /** Your translations of the texts. `left` holds `{time}`. */
  labels?: Partial<typeof defaultLabels>;
}

/** Counts down a length of time that can be started, paused and reset. */
function Timer({
  duration,
  running,
  defaultRunning = false,
  onRunningChange,
  onComplete,
  labels: ownLabels,
  className,
  children,
  ...props
}: TimerProps) {
  const labels = useLabels('countdown', defaultLabels, ownLabels);
  const full = Math.max(0, duration) * 1000;
  const [on, setOn] = useControllableState({ value: running, defaultValue: defaultRunning, onChange: onRunningChange });
  const [state, setState] = useState<{ full: number; left: number; end: number | null }>({ full, left: full, end: null });
  if (state.full !== full) setState({ full, left: full, end: null });

  // Starting turns time left into a moment to reach, pausing turns it back.
  // The clock is read here and not in render.
  useEffect(() => {
    if (!on) return;
    // Read outside the updaters: React may run those later than the press.
    const started = Date.now();
    // The clock can only be read here, so this state cannot be worked out while rendering.
    // eslint-disable-next-line react/set-state-in-effect
    setState((current) => ({ ...current, end: started + (current.left || current.full) }));
    return () => {
      const stopped = Date.now();
      setState((current) =>
        current.end === null ? current : { ...current, end: null, left: Math.max(0, current.end - stopped) },
      );
    };
  }, [on, full]);

  useRemaining(state.end, (left) => {
    // A tick that arrives as it is being paused must not move the time.
    setState((current) => (current.end === null ? current : { ...current, left }));
    if (left !== 0) return;
    setOn(false);
    onComplete?.();
  });

  const reset = useCallback(() => {
    setOn(false);
    setState((current) => ({ ...current, left: current.full, end: null }));
  }, [setOn]);
  const toggle = useCallback(() => setOn((current) => !current), [setOn]);

  useMilestones(Math.ceil(state.left / 1000), state.full, labels.done, labels.left);

  const context = useMemo(
    () => ({ duration: full, left: state.left, running: on, toggle, reset, labels }),
    [full, state.left, on, toggle, reset, labels],
  );
  return (
    <TimerContext value={context}>
      <div
        data-slot="timer"
        data-running={on || undefined}
        data-done={state.left === 0 || undefined}
        className={cn('grid w-full min-w-0 justify-items-center gap-4', className)}
        {...props}
      >
        {children}
      </div>
    </TimerContext>
  );
}

export interface TimerDisplayProps extends Omit<ComponentProps<'div'>, 'children'> {}

/** The time left, as `24:59`, or `1:04:59` from an hour up. */
function TimerDisplay({ className, 'aria-label': ariaLabel, ...props }: TimerDisplayProps) {
  const locale = useLocale();
  const { left, running, duration, labels } = useTimer();
  const element = useRef<HTMLDivElement>(null);
  const total = Math.ceil(left / 1000);
  const two = numberFormat(locale, { minimumIntegerDigits: 2 });
  const hours = Math.floor(total / 3600);
  const parts = [
    ...(duration >= 3_600_000 ? [numberFormat(locale).format(hours)] : []),
    two.format(Math.floor((total % 3600) / 60)),
    two.format(total % 60),
  ];

  // One beat at zero.
  const before = useRef(total);
  useEffect(() => {
    if (total === 0 && before.current > 0 && element.current) {
      motion(element.current, { scale: ['1', '1.08', '1'] }, { duration: 420 });
    }
    before.current = total;
  }, [total]);

  return (
    <div
      ref={element}
      data-slot="timer-display"
      role="timer"
      aria-label={ariaLabel ?? labels.timeLeft}
      dir="ltr"
      className={cn(
        'text-5xl leading-none font-semibold tabular-nums transition-colors duration-200',
        !running && total > 0 && total * 1000 < duration && 'text-muted-foreground',
        total === 0 && 'text-success-ink',
        className,
      )}
      {...props}
    >
      {parts.map((part, index) => (
        <Fragment key={parts.length - index}>
          {/* A colon as wide as a digit leaves the time in pieces. */}
          {index ? <span className="relative -top-[0.06em] [font-variant-numeric:normal]">:</span> : null}
          {part}
        </Fragment>
      ))}
    </div>
  );
}

export interface TimerSegmentsProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * How many pieces the time is cut into.
   * @default 24
   */
  count?: number;
}

/** The time as a row of cut pieces that go out one by one. */
function TimerSegments({ count = 24, className, ...props }: TimerSegmentsProps) {
  const { left, duration } = useTimer();
  const lit = duration ? Math.ceil((left / duration) * count) : 0;
  const done = left === 0;
  // Where the row stood before this change, so a refill starts at the first gap.
  const [change, setChange] = useState({ lit, from: lit });
  if (change.lit !== lit) setChange({ lit, from: change.lit });
  const refill = left === duration;
  const step = Math.min(25, 200 / Math.max(1, count - change.from));
  return (
    <div
      data-slot="timer-segments"
      aria-hidden="true"
      className={cn('flex h-6 w-full min-w-0 items-center gap-(--cut,2px)', className)}
      {...props}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          data-slot="timer-segment"
          data-lit={index < lit || undefined}
          // A refill runs along the row. Going out is one piece at a time anyway.
          style={{ transitionDelay: refill ? `${Math.round(Math.max(0, index - change.from) * step)}ms` : '0ms' }}
          className={cn(
            'h-full min-w-0 flex-1 rounded-cut border border-transparent bg-border first:rounded-s-md last:rounded-e-md',
            '[transition:scale_var(--spring-pop),background-color_160ms_ease,border-radius_var(--spring-loose)] motion-reduce:[transition:background-color_160ms_ease]',
            'scale-y-40 data-lit:scale-y-100 data-lit:bg-foreground motion-reduce:scale-y-100',
            'forced-colors:data-lit:bg-[CanvasText] forced-colors:data-lit:forced-color-adjust-none',
            done && 'scale-y-100 rounded-loose bg-success-edge',
          )}
        />
      ))}
    </div>
  );
}

export interface TimerToggleProps extends Omit<ButtonProps, 'children'> {}

/** Starts, pauses and resumes the timer. */
function TimerToggle({ onClick, className, ...props }: TimerToggleProps) {
  const { running, left, duration, toggle, labels } = useTimer();
  const label = running ? labels.pause : left > 0 && left < duration ? labels.resume : labels.start;
  return (
    <Button
      data-slot="timer-toggle"
      className={cn('min-w-28', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      {...props}
    >
      <Swap value={label}>{label}</Swap>
    </Button>
  );
}

export interface TimerResetProps extends Omit<ButtonProps, 'children'> {}

/** Puts the whole time back. */
function TimerReset({ onClick, variant = 'secondary', ...props }: TimerResetProps) {
  const { left, duration, running, reset, labels } = useTimer();
  return (
    <Button
      data-slot="timer-reset"
      variant={variant}
      disabled={!running && left === duration}
      // It turns itself off when pressed, and focus must not fall away with it.
      focusableWhenDisabled
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) reset();
      }}
      {...props}
    >
      {labels.reset}
    </Button>
  );
}

export { Countdown, Timer, TimerDisplay, TimerReset, TimerSegments, TimerToggle };
