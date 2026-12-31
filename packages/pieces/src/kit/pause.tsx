'use client';

import { useState, type ComponentProps } from 'react';
import { classes } from './style.tsx';

export interface PauseMotionProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** Name of the button while things move. */
  pause?: string;
  /** Name of the button while everything stands still. */
  play?: string;
}

/**
 * Stops everything on the page that moves by itself, and starts it again.
 * WCAG 2.2.2 asks for this as soon as something moves for more than five
 * seconds beside other content, so put one on every page with a loop.
 */
export function PauseMotion({ pause = 'Pause motion', play = 'Play motion', className, onClick, ...props }: PauseMotionProps) {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      {...props}
      className={classes('sp', className)}
      aria-label={paused ? play : pause}
      onClick={(event) => {
        onClick?.(event);
        document.documentElement.dataset.motion = paused ? 'running' : 'paused';
        setPaused(!paused);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M6 4.2v11.6a.8.8 0 0 0 1.200.7l9.300-5.800a.8.8 0 0 0 0-1.400L7.200 3.500A.8.8 0 0 0 6 4.200Z" /> : <path d="M5.500 4h2.500v12H5.500zM12 4h2.500v12H12z" />}
      </svg>
    </button>
  );
}
