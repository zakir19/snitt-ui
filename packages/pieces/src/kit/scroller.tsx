import type { ComponentProps } from 'react';
import { classes } from './style.tsx';

export interface ScrollerProps extends ComponentProps<'div'> {
  /** What is inside, for screen readers. */
  label: string;
  /** Height of the window you look through, in pixels. */
  height?: number;
}

/** A page in a frame, so a demo can show what happens while you scroll. It can be scrolled with the keyboard. */
export function Scroller({ label, height = 320, className, style, ...props }: ScrollerProps) {
  return (
    <div
      {...props}
      data-scroller
      role="region"
      aria-label={label}
      // Without this, someone with a keyboard could not scroll it.
      tabIndex={0}
      className={classes('sp', className)}
      style={{ position: 'relative', width: '100%', height, overflowY: 'auto', overflowX: 'clip', overscrollBehavior: 'contain', borderRadius: 12, ...style }}
    />
  );
}
