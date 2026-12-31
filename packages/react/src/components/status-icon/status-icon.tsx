'use client';

import { useId, type ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';

export type StatusIconStatus = 'idle' | 'pending' | 'success' | 'error' | 'warning';

const COLORS: Record<StatusIconStatus, string> = {
  idle: 'text-input',
  pending: 'text-muted-foreground',
  success: 'text-success-edge',
  error: 'text-destructive-edge',
  warning: 'text-warning-edge',
};

/** Marks are drawn into a mask, so they are cut out of the disc and show whatever is behind it. */
const MARKS: { status: StatusIconStatus; paths: string[] }[] = [
  { status: 'success', paths: ['M7.4 12.4 10.7 15.6 16.8 8.8'] },
  { status: 'error', paths: ['M8.8 8.8 15.2 15.2', 'M15.2 8.8 8.8 15.2'] },
  { status: 'warning', paths: ['M12 7 12 12.8', 'M12 16.6 12 16.7'] },
];

export interface StatusIconProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** Change it, and the icon draws its way to the new state. */
  status: StatusIconStatus;
  /**
   * Read by screen readers. Leave it out when text next to the icon says the
   * same thing.
   */
  label?: string;
}

/** One icon for the whole life of a task: waiting, running, done or failed. */
function StatusIcon({ status, label, className, ...props }: StatusIconProps) {
  const mask = useId();
  const done = status !== 'idle' && status !== 'pending';
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-slot="status-icon"
      data-status={status}
      className={cn('inline-flex size-4 shrink-0 transition-colors duration-150', COLORS[status], className)}
      {...props}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-full overflow-visible">
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="white" />
          {MARKS.map((mark) =>
            mark.paths.map((path, index) => (
              <path
                key={path}
                d={path}
                pathLength="1"
                stroke="black"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1 2"
                className={cn(
                  'snitt-draw',
                  status === mark.status ? '[stroke-dashoffset:0]' : 'opacity-0 [stroke-dashoffset:1.1]',
                )}
                style={{ transitionDelay: status === mark.status ? `${190 + index * 90}ms` : '0ms' }}
              />
            )),
          )}
        </mask>
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="2.2"
          className={cn('transition-opacity duration-150', done ? 'opacity-0' : status === 'pending' ? 'opacity-25' : 'opacity-100')}
        />
        <circle
          cx="12"
          cy="12"
          r="9"
          pathLength="100"
          strokeDasharray={done ? '100 0' : '28 72'}
          strokeLinecap="round"
          stroke="currentColor"
          strokeWidth="2.2"
          className={cn(
            // Where it stopped, the arc grows into the whole ring, and the disc then fills it.
            'origin-center animate-[snitt-spin_800ms_linear_infinite] [transition:stroke-dasharray_180ms_var(--ease-snap),opacity_150ms_ease] motion-reduce:animate-[snitt-spin_2400ms_linear_infinite] motion-reduce:[transition:opacity_150ms_ease]',
            status === 'idle' ? 'opacity-0' : 'opacity-100',
            status !== 'pending' && '[animation-play-state:paused]',
          )}
        />
        <circle
          cx="12"
          cy="12"
          r="11"
          fill="currentColor"
          mask={`url(#${mask})`}
          className={cn('snitt-disc origin-center', done ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}
          style={{ transitionDelay: done ? '100ms' : '0ms' }}
        />
      </svg>
    </span>
  );
}

export { StatusIcon };
