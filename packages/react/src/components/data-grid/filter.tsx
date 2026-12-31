'use client';

import { useId } from 'react';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { Checkbox, CheckboxGroup } from '../checkbox/checkbox.tsx';
import type { DataGridColumn } from './columns.ts';
import { isActive } from './columns.ts';
import type { DataGridLabels } from './labels.ts';

const fieldStyles = 'sn-well h-9 w-full min-w-0 px-2.5 text-sm pointer-coarse:text-base';

/** The inside of a column's filter popover. It narrows the rows as you type. */
export function ColumnFilter<TData>({
  column,
  value,
  onChange,
  labels,
}: {
  column: DataGridColumn<TData>;
  value: unknown;
  onChange: (value: unknown) => void;
  labels: DataGridLabels;
}) {
  const id = useId();
  const type = column.type ?? 'text';
  const set = (next: unknown): void => onChange(isActive(next) ? next : undefined);

  let field;
  if (type === 'number' || type === 'date') {
    const [from, to] = (value ?? [null, null]) as [number | string | null, number | string | null];
    const read = (text: string): number | string | null => (text === '' ? null : type === 'number' ? Number(text) : text);
    field = (
      <div className={type === 'number' ? 'grid grid-cols-2 gap-2' : 'grid gap-2'}>
        {[
          { text: labels.from, now: from, next: (part: number | string | null) => set([part, to]) },
          { text: labels.to, now: to, next: (part: number | string | null) => set([from, part]) },
        ].map(({ text, now, next }) => (
          <label key={text} className="grid min-w-0 gap-1 text-xs text-muted-foreground">
            {text}
            <input
              type={type}
              inputMode={type === 'number' ? 'decimal' : undefined}
              value={now ?? ''}
              onChange={(event) => next(read(event.target.value))}
              // The spin arrows would crowd a field this narrow, and the arrow keys do the same.
              className={cn(fieldStyles, '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none')}
            />
          </label>
        ))}
      </div>
    );
  } else if (type === 'select' || type === 'boolean') {
    const options =
      type === 'boolean'
        ? [
            { value: 'true', label: labels.yes },
            { value: 'false', label: labels.no },
          ]
        : (column.options ?? []);
    field = (
      <CheckboxGroup
        aria-label={column.header}
        value={(value as string[] | undefined) ?? []}
        onValueChange={(next) => set(next)}
        className="max-h-56 gap-0 overflow-y-auto"
      >
        {options.map((option) => (
          <label key={option.value} className="flex min-h-8 cursor-pointer items-center gap-2.5 text-sm wrap-anywhere">
            <Checkbox value={option.value} />
            {option.label}
          </label>
        ))}
      </CheckboxGroup>
    );
  } else {
    field = (
      <label htmlFor={id} className="grid gap-1 text-xs text-muted-foreground">
        {labels.contains}
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={(value as string | undefined) ?? ''}
          onChange={(event) => set(event.target.value)}
          className={fieldStyles}
        />
      </label>
    );
  }

  return (
    <div data-slot="data-grid-filter" className="grid gap-3">
      {field}
      <Button variant="ghost" size="sm" className="justify-self-end" disabled={!isActive(value)} focusableWhenDisabled onClick={() => onChange(undefined)}>
        {labels.clear}
      </Button>
    </div>
  );
}
