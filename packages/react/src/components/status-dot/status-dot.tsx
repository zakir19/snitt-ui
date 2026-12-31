'use client';

import { useEffect, useId, useRef, type ComponentProps } from 'react';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type Status = 'online' | 'away' | 'busy' | 'offline';

const defaultLabels: Record<Status, string> = { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' };

const COLORS: Record<Status, string> = {
  online: 'text-success-edge',
  away: 'text-warning-edge',
  busy: 'text-destructive-edge',
  offline: 'text-muted-foreground',
};

/** A piece cut out of the dot, there or not. It grows in and out, so one shape turns into the next. */
const cut = 'origin-center [transform-box:fill-box] [transition:scale_var(--spring-pop)] motion-reduce:transition-none';
const size = (on: boolean) => (on ? '[scale:1]' : '[scale:0]');

export interface StatusDotProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** Each has its own shape as well as its own colour. */
  status: Status;
  /**
   * Read by screen readers. Defaults to the name of the status. Pass an empty
   * string when the text beside the dot already says it.
   */
  label?: string;
}

/** Whether someone or something is there: online, away, busy or offline. */
function StatusDot({ status, label, className, ...props }: StatusDotProps) {
  const labels = useLabels('status-dot', defaultLabels);
  const name = label ?? labels[status];
  const mask = useId();
  const ripple = useRef<HTMLSpanElement>(null);
  const was = useRef(status);

  useEffect(() => {
    if (was.current === status) return;
    was.current = status;
    // One ripple says "this changed", then it is still again.
    if (ripple.current) motion(ripple.current, { scale: ['1', '2.4'], opacity: [0.7, 0] }, { duration: 600 });
  }, [status]);

  return (
    <span
      role={name ? 'img' : undefined}
      aria-label={name || undefined}
      aria-hidden={name ? undefined : true}
      data-slot="status-dot"
      data-status={status}
      className={cn('relative inline-block size-2.5 shrink-0 transition-colors duration-150', COLORS[status], className)}
      {...props}
    >
      <span ref={ripple} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-current opacity-0" />
      <svg viewBox="0 0 12 12" aria-hidden="true" className="block size-full forced-colors:text-[CanvasText]">
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="12" height="12">
          <rect width="12" height="12" fill="white" />
          <circle cx="3" cy="3.4" r="4" fill="black" className={cn(cut, size(status === 'away'))} />
          <rect x="2" y="4.75" width="8" height="2.5" rx="1" fill="black" className={cn(cut, size(status === 'busy'))} />
          <circle cx="6" cy="6" r="3" fill="black" className={cn(cut, size(status === 'offline'))} />
        </mask>
        <circle cx="6" cy="6" r="6" fill="currentColor" mask={`url(#${mask})`} />
      </svg>
    </span>
  );
}

export { StatusDot };
