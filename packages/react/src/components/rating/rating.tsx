'use client';

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { StarIcon } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type RatingSize = 'sm' | 'default' | 'lg';

const defaultLabels = defineLabels({
  group: 'Rating',
  value: { one: '{value} of {count} star', other: '{value} of {count} stars' },
  empty: 'Not rated',
  named: '{name}: {score}',
  cleared: 'Rating cleared',
});

export type RatingLabels = typeof defaultLabels;

/** The box each star is pressed in, the star in it, and the pull that lines the first star up with text above. */
const sizes: Record<RatingSize, { cell: string; icon: string; pull: string; shown: string }> = {
  sm: { cell: 'size-7 pointer-coarse:size-11', icon: 'size-4.5', pull: '-ms-1.25 pointer-coarse:-ms-3', shown: 'size-4' },
  default: { cell: 'size-9 pointer-coarse:size-11', icon: 'size-6', pull: '-ms-1.5 pointer-coarse:-ms-2.5', shown: 'size-5' },
  lg: { cell: 'size-11', icon: 'size-8', pull: '-ms-1.5', shown: 'size-6' },
};

export interface RatingProps
  extends Omit<RadioGroupPrimitive.Props<number>, 'className' | 'value' | 'defaultValue' | 'onValueChange' | 'children'> {
  /** The rating, when you own it. 0 means none. */
  value?: number;
  /**
   * The rating at the start.
   * @default 0
   */
  defaultValue?: number;
  /** Called with the new rating, or 0 when it is cleared. */
  onValueChange?: (value: number) => void;
  /**
   * How many stars there are.
   * @default 5
   */
  max?: number;
  /**
   * Lets half a star be chosen. A read-only rating shows any fraction without it.
   * @default false
   */
  allowHalf?: boolean;
  /**
   * Choosing the chosen star again takes the rating away.
   * @default true
   */
  clearable?: boolean;
  /** Another shape than the star: any icon that can be filled. */
  icon?: ReactNode;
  /**
   * How large the stars are.
   * @default 'default'
   */
  size?: RatingSize;
  /** Your translations of the built-in texts. */
  labels?: Partial<RatingLabels>;
  className?: string;
}

/** One star: its outline, and over it the filled shape, cut off where the rating ends. */
function Star({ fill, icon, className }: { fill: number; icon: ReactNode; className: string }) {
  return (
    <span aria-hidden="true" data-slot="rating-icon" className={cn('pointer-events-none relative block [&_svg]:size-full', className)}>
      <span className="block size-full text-input forced-colors:in-data-disabled:text-[GrayText] in-data-disabled:text-border in-data-invalid:text-destructive-edge [&>svg]:block [&>svg]:fill-transparent">
        {icon}
      </span>
      <span
        data-slot="rating-fill"
        data-fill={fill}
        style={{ '--fill': fill } as CSSProperties}
        className={cn(
          'absolute inset-0 text-primary [&>svg]:block [&>svg]:fill-current',
          // Filling is instant under the pointer. Only taking the fill away takes a moment.
          '[clip-path:inset(0_calc((1-var(--fill))*100%)_0_0)] rtl:[clip-path:inset(0_0_0_calc((1-var(--fill))*100%))]',
          fill === 0 && '[transition:clip-path_110ms_var(--ease-snap)] motion-reduce:transition-none',
          'in-data-readonly:text-foreground in-data-disabled:text-muted-foreground forced-colors:in-data-disabled:text-[GrayText]',
        )}
      >
        {icon}
      </span>
    </span>
  );
}

/** Stars to choose from, or to read. A read-only rating is one picture with a name such as “4.5 of 5 stars”. */
function Rating({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  allowHalf = false,
  clearable = true,
  icon = <StarIcon />,
  size = 'default',
  labels,
  readOnly = false,
  disabled = false,
  name,
  className,
  onKeyDown,
  onPointerLeave,
  ref,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  ...props
}: RatingProps) {
  const ownId = useId();
  const text = useLabels('rating', defaultLabels, labels);
  const locale = useLocale();
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [preview, setPreview] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => mergeRefs<HTMLDivElement>(root, ref), [ref]);
  const look = sizes[size];
  const stars = Array.from({ length: max }, (_, index) => index);
  const format = (number: number): string => numberFormat(locale, { maximumFractionDigits: 1 }).format(number);
  // The score keeps one decimal. The noun follows the number of stars.
  const nameOf = (number: number): string => fillLabel(locale, text.value, { value: format(number), count: max });
  const shown = preview ?? value;
  const fillOf = (index: number): number => Math.max(0, Math.min(1, shown - index));

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const form = root.current?.closest('form');
    if (!form) return;
    const reset = (event: Event): void => {
      if (!event.defaultPrevented) setValue(defaultValue);
    };
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [defaultValue, setValue]);

  if (readOnly) {
    const score = value > 0 ? nameOf(value) : text.empty;
    return (
      <div
        ref={refs}
        id={id ?? ownId}
        role="img"
        // A name of your own says what is rated; the score has to stay in it.
        aria-label={ariaLabel ? fillLabel(locale, text.named, { name: ariaLabel, score }) : score}
        aria-labelledby={labelledBy ? `${labelledBy} ${id ?? ownId}` : undefined}
        data-slot="rating"
        data-readonly=""
        data-disabled={disabled || undefined}
        className={cn('inline-flex w-fit max-w-full flex-wrap items-center gap-0.5 align-middle', className)}
        {...(props as object)}
      >
        {stars.map((index) => (
          <Star key={index} fill={fillOf(index)} icon={icon} className={look.shown} />
        ))}
        {name ? <input type="hidden" name={name} value={value || ''} disabled={disabled} /> : null}
      </div>
    );
  }

  const clear = (): void => {
    setPreview(null);
    setValue(0);
    announce(text.cleared);
  };

  // A wave runs up to the chosen star, which jumps the furthest and lands.
  const wave = (chosen: number): void => {
    const icons = root.current?.querySelectorAll('[data-slot=rating-icon]') ?? [];
    const last = Math.ceil(chosen) - 1;
    icons.forEach((node, index) => {
      if (index > last) return;
      motion(node, { scale: index === last ? ['0.85', '1.28', '1'] : ['1', '1.14', '1'] }, {
        duration: index === last ? 320 : 240,
        delay: Math.min(index * 25, 100),
        fill: 'backwards',
      });
    });
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event as never);
    if (event.defaultPrevented || disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const digit = /^[0-9]$/.test(event.key) ? Number(event.key) : null;
    if (clearable && (digit === 0 || event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      if (value) clear();
    } else if (digit) {
      event.preventDefault();
      const next = Math.min(digit, max);
      setPreview(null);
      setValue(next);
      root.current?.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus();
    }
  };

  return (
    <RadioGroupPrimitive<number>
      ref={refs}
      id={id}
      data-slot="rating"
      aria-label={ariaLabel ?? (labelledBy ? undefined : text.group)}
      // Left out when there is none, so the one a `Field` gives stands.
      {...(labelledBy ? { 'aria-labelledby': labelledBy } : null)}
      value={value}
      onValueChange={(next) => {
        setPreview(null);
        setValue(next);
      }}
      name={name}
      disabled={disabled}
      onKeyDown={keys}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setPreview(null);
      }}
      className={cn('flex w-fit max-w-[calc(100%+0.75rem)] flex-wrap items-center', look.pull, allowHalf && '-ms-3', className)}
      {...props}
    >
      {stars.map((index) => (
        <span
          key={index}
          data-slot="rating-item"
          className={cn(
            'group/star relative grid place-items-center rounded-md has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring',
            look.cell,
            // Two halves need 24 pixels each.
            allowHalf && 'w-12 pointer-coarse:w-12',
          )}
        >
          <span className="pointer-events-none block [transition:scale_var(--spring-pop)] group-active/star:[scale:0.85] group-active/star:duration-90 in-data-disabled:[scale:1] motion-reduce:[scale:1]">
            <Star fill={fillOf(index)} icon={icon} className={look.icon} />
          </span>
          {(allowHalf ? [0.5, 1] : [1]).map((step) => {
            const own = index + step;
            return (
              <RadioPrimitive.Root<number>
                key={step}
                value={own}
                data-value={own}
                data-slot="rating-option"
                aria-label={nameOf(own)}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse' && !disabled) setPreview(own);
                }}
                onClick={(event) => {
                  if (disabled) return;
                  if (value === own) {
                    if (clearable) clear();
                    return;
                  }
                  if (event.detail > 0) wave(own);
                }}
                className={cn(
                  // The star draws the ring, whole, so it never cuts through a half. Forced colours repaint this one.
                  'sn-focus-inset absolute inset-y-0 cursor-pointer rounded-md focus-visible:[outline-color:transparent] data-disabled:cursor-not-allowed',
                  !allowHalf ? 'inset-x-0' : step === 1 ? 'inset-e-0 w-1/2' : 'inset-s-0 w-1/2',
                )}
              />
            );
          })}
        </span>
      ))}
    </RadioGroupPrimitive>
  );
}

export { Rating };
