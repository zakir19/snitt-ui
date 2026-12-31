import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { setSpeed, SPEEDS, useSpeed, type Speed } from '../lib/slow-motion.ts';

const NAMES: Record<Speed, string> = { 1: 'Normal', 0.25: 'Slow', 0.1: 'Slowest' };

/** Plays everything on the page slower, so you can see how it moves. */
export function SpeedControl({ size }: { size?: 'sm' }) {
  const speed = useSpeed();
  return (
    <SegmentedControl
      aria-label="Speed of all movement on this site"
      size={size}
      value={String(speed)}
      onValueChange={(value) => setSpeed(Number(value) as Speed)}
    >
      {SPEEDS.map((option) => (
        <SegmentedControlItem key={option} value={String(option)}>
          {NAMES[option]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
