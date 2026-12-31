'use client';

import { ChevronDownIcon } from 'lucide-react';
import { useCallback, useId, useState, type ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = { more: 'Show more', less: 'Show less' };

export interface ExpandableTextBodyProps extends ComponentProps<'div'> {
  lines: number;
  defaultOpen: boolean;
  open: boolean | undefined;
  onOpenChange: ((open: boolean) => void) | undefined;
  labels: Partial<typeof defaultLabels> | undefined;
  textClassName: string;
}

/** The part of `ExpandableText` that runs in the browser. */
export function ExpandableTextBody({
  lines,
  defaultOpen,
  open: controlled,
  onOpenChange,
  labels,
  textClassName,
  className,
  children,
  style,
  ...props
}: ExpandableTextBodyProps) {
  const text = useLabels('expandable-text', defaultLabels, labels);
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  const [overflows, setOverflows] = useState(false);
  const id = useId();

  // Measured only while clamped: open text has nothing left over to compare.
  const measure = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      const check = (): void => {
        if (element.dataset.clamped !== undefined) setOverflows(element.scrollHeight > element.clientHeight + 1);
      };
      const size = new ResizeObserver(check);
      size.observe(element);
      return () => size.disconnect();
    },
    [],
  );

  return (
    <div data-slot="expandable-text" data-open={open || undefined} className={cn('grid justify-items-start gap-1', className)} style={style} {...props}>
      <AutoHeight className="w-full">
        <div
          ref={measure}
          id={id}
          data-slot="expandable-text-content"
          data-clamped={open ? undefined : ''}
          className={cn(textClassName, !open && 'line-clamp-(--lines)')}
          style={{ ['--lines' as string]: lines }}
        >
          {children}
        </div>
      </AutoHeight>
      {overflows || open ? (
        <button
          type="button"
          data-slot="expandable-text-toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOwn(!open);
            onOpenChange?.(!open);
          }}
          className="sn-press sn-focus sn-target relative -mx-1 inline-flex cursor-pointer items-center gap-1 rounded-sm px-1 text-sm font-medium text-primary-ink underline-offset-4 hover:underline"
        >
          <Swap value={open}>{open ? text.less : text.more}</Swap>
          <ChevronDownIcon
            aria-hidden="true"
            className={cn('size-4 [transition:rotate_var(--spring-pop)] motion-reduce:transition-none', open && 'rotate-180')}
          />
        </button>
      ) : null}
    </div>
  );
}
