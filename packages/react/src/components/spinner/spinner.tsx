'use client';

import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { loading: 'Loading' };

export interface SpinnerProps extends Omit<ComponentProps<'span'>, 'children'> {
  /**
   * What is loading, for screen readers. Pass an empty string when text next to
   * the spinner already says it, the same way you would with `alt`.
   * @default 'Loading'
   */
  label?: string;
}

/** Shows that something is in progress when you cannot say how long it takes. */
export function Spinner({ label: own, className, ...props }: SpinnerProps) {
  const labels = useLabels('spinner', defaultLabels);
  const label = own ?? labels.loading;
  return (
    <span
      data-slot="spinner"
      role={label ? 'status' : undefined}
      aria-hidden={label ? undefined : true}
      className={cn('inline-flex size-4 shrink-0', className)}
      {...props}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        aria-hidden="true"
        className="size-full animate-[snitt-spin_700ms_linear_infinite] motion-reduce:animate-[snitt-spin_2400ms_linear_infinite]"
      >
        {/* A ring with a piece cut out and pushed on by the rotation. */}
        <circle cx="12" cy="12" r="9.5" pathLength="100" strokeDasharray="66 34" strokeDashoffset="-31" opacity="0.25" />
        <circle cx="12" cy="12" r="9.5" pathLength="100" strokeDasharray="26 74" strokeDashoffset="-1" />
      </svg>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
