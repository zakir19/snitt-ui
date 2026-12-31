'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { cva } from 'class-variance-authority';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion, travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type TextareaSize = 'sm' | 'default' | 'lg';

const defaultLabels = defineLabels({
  limit: { one: 'Up to {count} character', other: 'Up to {count} characters' },
  left: { one: '{count} character left', other: '{count} characters left' },
  full: 'Character limit reached',
});

export type TextareaLabels = typeof defaultLabels;

// The padding makes one row exactly as tall as an Input of the same size.
const textareaVariants = cva(
  [
    'sn-well block w-full min-w-0 resize-none overflow-y-auto text-sm [field-sizing:content] placeholder:text-muted-foreground pointer-coarse:text-base',
    'min-h-[calc(var(--min-rows)*1lh+var(--pad)*2+2px)] max-h-[calc(var(--max-rows)*1lh+var(--pad)*2+2px)] py-(--pad)',
  ],
  {
    variants: {
      size: {
        sm: 'rounded-md px-2.5 [--pad:5px]',
        default: 'px-3 [--pad:7px]',
        lg: 'px-3.5 text-base [--pad:9px]',
      } satisfies Record<TextareaSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

type Tone = 'calm' | 'near' | 'full';

/** The last fifth of the allowance, and never more than twenty characters. */
function toneOf(length: number, max: number): Tone {
  if (length >= max) return 'full';
  return max - length <= Math.min(20, Math.ceil(max / 5)) ? 'near' : 'calm';
}

const lengthOf = (value: ComponentProps<'textarea'>['value']): number => String(value ?? '').length;

export interface TextareaProps extends Omit<ComponentProps<'textarea'>, 'className' | 'children' | 'rows'> {
  /**
   * Padding and text size. One row is as tall as an `Input` of the same size.
   * @default 'default'
   */
  size?: TextareaSize;
  /**
   * The height it starts at, in lines of text.
   * @default 3
   */
  minRows?: number;
  /**
   * It grows with its text up to this many lines, then scrolls.
   * @default 10
   */
  maxRows?: number;
  /**
   * Shows how much of `maxLength` is used. It needs `maxLength`.
   * @default false
   */
  counter?: boolean;
  /** Called with the new text on every change. */
  onValueChange?: (value: string) => void;
  /** Translations of the counter texts. `{count}` is filled in. */
  labels?: Partial<TextareaLabels>;
  /** Goes on the text box. With `counter`, set a width on a parent, so the count stays beside it. */
  className?: string;
}

/** Several lines of text. It grows as you type, so nothing hides behind a scrollbar. */
function Textarea({
  size,
  minRows = 3,
  maxRows = 10,
  counter = false,
  maxLength,
  value,
  defaultValue,
  onValueChange,
  onChange,
  labels: ownLabels,
  className,
  style,
  ref,
  'aria-describedby': describedBy,
  ...props
}: TextareaProps) {
  const labels = useLabels('textarea', defaultLabels, ownLabels);
  const locale = useLocale();
  const limitId = useId();
  const field = useRef<HTMLTextAreaElement | null>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const typedByHand = useRef(false);
  const height = useRef(0);
  const [typed, setTyped] = useState(() => lengthOf(defaultValue));
  const length = value === undefined ? typed : lengthOf(value);
  const max = counter ? maxLength : undefined;
  const tone = max === undefined ? 'calm' : toneOf(length, max);
  // Kept the same between renders, or your ref would be taken back and handed over on every key.
  const both = useMemo(() => mergeRefs(field, ref), [ref]);

  useEffect(() => {
    if (max !== undefined) prepareAnnouncer();
  }, [max]);

  // `field-sizing` does the growing where it exists. Elsewhere the height is measured.
  // A value the app filled in or cleared eases to its new height; typing never does.
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    if (!CSS.supports('field-sizing', 'content')) {
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight + 2}px`;
    }
    const next = element.offsetHeight;
    const last = height.current;
    height.current = next;
    if (value !== undefined && !typedByHand.current && last && last !== next) {
      travel(element, 'height', [last - next], { spring: 'move', rest: next });
    }
    typedByHand.current = false;
  }, [value, typed, minRows, maxRows, size]);

  useEffect(() => {
    const element = field.current;
    const form = element?.form;
    if (!element) return;
    // A form reset changes the text without telling React.
    const reset = (): void => {
      setTimeout(() => setTyped(element.value.length));
    };
    // The browser swallows what does not fit. The counter shows that it did.
    const refuse = (event: InputEvent): void => {
      if (max === undefined || !event.inputType.startsWith('insert') || element.value.length < max) return;
      if (element.selectionStart !== element.selectionEnd || !chip.current) return;
      motion(chip.current, { translate: ['0px', '-4px', '3px', '-2px', '0px'] }, { duration: 260 });
    };
    form?.addEventListener('reset', reset);
    element.addEventListener('beforeinput', refuse);
    return () => {
      form?.removeEventListener('reset', reset);
      element.removeEventListener('beforeinput', refuse);
    };
  }, [max]);

  const count = (number: number): string => numberFormat(locale).format(number);

  const control = (
    <FieldPrimitive.Control
      data-slot="textarea"
      render={<textarea rows={minRows} />}
      className={cn(textareaVariants({ size }), className)}
      style={{ '--min-rows': minRows, '--max-rows': Math.max(minRows, maxRows), ...style } as CSSProperties}
      {...(props as FieldPrimitive.Control.Props)}
      {...(value === undefined ? { defaultValue } : { value })}
      ref={both}
      maxLength={maxLength}
      aria-describedby={max === undefined ? describedBy : cn(describedBy, limitId)}
      onChange={(event) => {
        const area = event as unknown as React.ChangeEvent<HTMLTextAreaElement>;
        const next = area.currentTarget.value;
        typedByHand.current = true;
        if (max !== undefined) {
          const after = toneOf(next.length, max);
          // Said once, when a line is crossed, not on every key.
          if (after !== tone && after !== 'calm' && next.length > length) {
            announce(after === 'full' ? labels.full : fillLabel(locale, labels.left, { count: max - next.length }));
          }
        }
        setTyped(next.length);
        onChange?.(area);
        onValueChange?.(next);
      }}
    />
  );

  if (max === undefined) return control;

  return (
    <div data-slot="textarea-wrapper" className="grid w-full min-w-0 gap-1">
      {control}
      <span id={limitId} className="sr-only">
        {fillLabel(locale, labels.limit, { count: max })}
      </span>
      <span
        ref={chip}
        aria-hidden="true"
        dir="ltr"
        data-slot="textarea-counter"
        data-tone={tone}
        className={cn(
          'relative isolate justify-self-end rounded-md px-1.5 text-xs leading-5 text-muted-foreground tabular-nums [transition:color_120ms,border-radius_var(--spring-loose)]',
          // Near the end a block comes loose behind the number.
          'before:absolute before:inset-0 before:-z-1 before:scale-60 before:rounded-[inherit] before:opacity-0 before:[transition:scale_var(--spring-loose),opacity_120ms,background-color_120ms] motion-reduce:before:scale-100',
          'data-[tone=near]:text-warning-foreground data-[tone=near]:before:scale-100 data-[tone=near]:before:bg-warning data-[tone=near]:before:opacity-100',
          'data-[tone=full]:rounded-loose data-[tone=full]:font-medium data-[tone=full]:text-destructive-foreground data-[tone=full]:before:scale-100 data-[tone=full]:before:bg-destructive data-[tone=full]:before:opacity-100',
          'forced-colors:data-[tone=full]:border forced-colors:data-[tone=full]:border-[CanvasText]',
        )}
      >
        {count(length)} / {count(max)}
      </span>
    </div>
  );
}

export { Textarea, textareaVariants };
