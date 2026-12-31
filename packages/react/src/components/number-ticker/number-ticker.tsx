'use client';

import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { numberFormat } from '../../lib/intl.ts';
import { travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

export interface NumberTickerProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** Change it, and only the digits that differ roll over. */
  value: number;
  /** How to write the number, for example `{ style: 'currency', currency: 'SEK' }`. */
  format?: Intl.NumberFormatOptions;
}

interface Piece {
  /** The same place in the number keeps the same key, so only what differs rolls over. */
  key: string;
  text: string;
}

/**
 * Digits roll one by one, counted from the decimal point: the units stay the
 * units when a digit is added in front. What stands before and after them, a
 * currency or a word, stays whole, so joined letters stay joined.
 */
function piecesOf(parts: readonly Intl.NumberFormatPart[]): Piece[] {
  // A box with only an ordinary space in it has no width.
  const write = (some: readonly Intl.NumberFormatPart[]): string => some.map((part) => part.value).join('').replaceAll(' ', '\u00a0');
  const first = parts.findIndex((part) => part.type === 'integer');
  if (first < 0) return [{ key: 'before', text: write(parts) }];
  const end = parts.findLastIndex((part) => part.type === 'integer' || part.type === 'fraction') + 1;
  const point = parts.findIndex((part) => part.type === 'decimal');
  const whole = parts.slice(first, point < 0 ? end : point).flatMap((part) => (part.type === 'integer' ? [...part.value] : [write([part])]));
  const fraction = point < 0 ? [] : [...write(parts.slice(point + 1, end))];
  return [
    { key: 'before', text: write(parts.slice(0, first)) },
    ...whole.map((text, index) => ({ key: `whole ${whole.length - index}`, text })),
    { key: 'point', text: point < 0 ? '' : write(parts.slice(point, point + 1)) },
    ...fraction.map((text, index) => ({ key: `fraction ${index}`, text })),
    { key: 'after', text: write(parts.slice(end)) },
  ].filter((piece) => piece.text);
}

/** The room the pieces need. Their boxes cannot say it: those may still be on their way to a new width. */
function roomOf(list: HTMLElement): number {
  let room = 0;
  for (const swap of list.querySelectorAll(':scope > :not([data-ghost]) > [data-slot=swap]')) {
    if (swap.firstElementChild) room += parseFloat(getComputedStyle(swap.firstElementChild).width) || 0;
  }
  return room;
}

/** A number whose digits roll to the new value, up when it grows and down when it shrinks. */
function NumberTicker({ value, format, className, ...props }: NumberTickerProps) {
  const locale = useLocale();
  const list = useListMotion<HTMLSpanElement>({ spring: 'move', anchor: 'right' });
  const box = useRef<HTMLSpanElement>(null);
  const both = useMemo(() => mergeRefs(box, list), [list]);
  const parts = numberFormat(locale, format).formatToParts(value);
  const text = parts.map((part) => part.value).join('');

  // The box narrows and widens along with the digits, so what follows is never
  // drawn over a digit that is still leaving, and the units stand still in a
  // column that is aligned to the end.
  const room = useRef<number>(undefined);
  useLayoutEffect(() => {
    if (!box.current) return;
    const next = roomOf(box.current);
    if (room.current !== undefined && room.current !== next) travel(box.current, 'width', [room.current - next], { spring: 'move', rest: next });
    room.current = next;
  }, [text]);

  const [last, setLast] = useState<{ value: number; direction: 'up' | 'down' }>({ value, direction: 'up' });
  // Object.is, because NaN never equals itself and would render for ever.
  if (!Object.is(last.value, value)) setLast({ value, direction: value > last.value ? 'up' : 'down' });

  return (
    <span data-slot="number-ticker" className={cn('inline-flex tabular-nums', className)} {...props}>
      <span className="sr-only">{text}</span>
      {/* Each character is its own box, so in a right-to-left page they would line up backwards. */}
      <span ref={both} dir="ltr" aria-hidden="true" className="relative inline-flex justify-end">
        {piecesOf(parts).map(({ key, text: characters }) => (
          // Only digits get equal widths: a comma as wide as a digit tears the number apart.
          <span key={key} className={cn('inline-block shrink-0', !/\p{N}/u.test(characters) && 'normal-nums')}>
            <Swap value={characters} direction={last.direction}>
              {characters}
            </Swap>
          </span>
        ))}
      </span>
    </span>
  );
}

export { NumberTicker };
