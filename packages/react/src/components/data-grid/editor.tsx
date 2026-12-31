'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { announce } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { cn } from '../../lib/utils.ts';
import { useLocale } from '../locale-provider/locale-provider.tsx';
import { parseNumber, type DataGridColumn } from './columns.ts';

/** Where focus goes after a change is kept. `none` when it left by itself. */
export type EditMove = 'stay' | 'down' | 'next' | 'previous' | 'none';

/** The field that takes the place of a cell's value. Enter keeps the change and Escape drops it. */
export function CellEditor<TData>({
  column,
  row,
  initial,
  notNumber,
  onDone,
}: {
  column: DataGridColumn<TData>;
  row: TData;
  /** The character that started the edit, which replaces the old value. */
  initial: string | undefined;
  /** What to say when a number column gets something else. */
  notNumber: string;
  /** `value` is `undefined` when nothing should change. */
  onDone: (value: unknown, move: EditMove) => void;
}) {
  const locale = useLocale();
  const type = column.type ?? 'text';
  const old = column.accessor(row);
  const [text, setText] = useState(initial ?? String(old ?? ''));
  const [error, setError] = useState<string>();
  const field = useRef<HTMLInputElement & HTMLSelectElement>(null);
  const done = useRef(false);
  const id = useId();

  useEffect(() => {
    const element = field.current;
    element?.focus();
    if (initial === undefined && element instanceof HTMLInputElement) element.select();
  }, [initial]);

  const finish = (move: EditMove, keep: boolean, raw = text): void => {
    if (done.current) return;
    let next: unknown = raw;
    if (type === 'number') next = raw.trim() === '' ? null : parseNumber(raw, locale);
    const changed = keep && String(next ?? '') !== String(old ?? '');
    const problem = !changed
      ? undefined
      : typeof next === 'number' && Number.isNaN(next)
        ? notNumber
        : column.validate?.(next as never, row);
    // Leaving a value that is wrong drops it. Enter and Tab keep you here until it is right.
    if (problem && move !== 'none') {
      setError(problem);
      announce(problem, 'assertive');
      return;
    }
    done.current = true;
    onDone(changed && !problem ? next : undefined, move);
  };

  const shared = {
    ref: field,
    'aria-label': column.header,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? id : undefined,
    onBlur: () => finish('none', true),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (isComposing(event)) return;
      if (event.key === 'Enter') finish('down', true);
      else if (event.key === 'Tab') finish(event.shiftKey ? 'previous' : 'next', true);
      else if (event.key === 'Escape') finish('stay', false);
      else return event.stopPropagation();
      event.preventDefault();
      event.stopPropagation();
    },
    className: cn(
      'sn-well absolute inset-0.5 h-[calc(100%-0.25rem)] w-[calc(100%-0.25rem)] min-w-0 rounded-md px-2 text-sm pointer-coarse:text-base',
      type === 'number' && 'text-end tabular-nums',
    ),
  };

  return (
    <>
      {type === 'select' ? (
        <select
          {...shared}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        >
          {column.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...shared}
          type={type === 'date' ? 'date' : 'text'}
          inputMode={type === 'number' ? 'decimal' : undefined}
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(undefined);
          }}
        />
      )}
      {error ? (
        <span
          id={id}
          data-slot="data-grid-error"
          className="absolute inset-s-0.5 top-full z-10 w-max max-w-64 rounded-md border border-transparent bg-destructive px-2 py-1 text-start text-xs whitespace-normal normal-nums text-destructive-foreground"
        >
          {error}
        </span>
      ) : null}
    </>
  );
}
