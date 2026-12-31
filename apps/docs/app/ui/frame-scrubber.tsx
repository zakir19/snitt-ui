import { Button } from '@snitt-ui/react/button';
import { Slider } from '@snitt-ui/react/slider';
import { useRef, useState, type ReactNode } from 'react';

/**
 * Holds a movement still so you can drag through it. It triggers the movement,
 * catches every animation that starts, and sets their time from the slider.
 */
export function FrameScrubber({ children, onPlay, label, length = 500 }: { children: ReactNode; onPlay: () => void; label: string; length?: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const held = useRef<Animation[]>([]);
  const [time, setTime] = useState(0);

  const release = (): void => {
    for (const animation of held.current) animation.finish();
    held.current = [];
  };

  const seek = (next: number): void => {
    setTime(next);
    for (const animation of held.current) {
      const end = Number(animation.effect?.getComputedTiming().endTime ?? 0);
      animation.currentTime = Math.min(next, end - 0.01);
    }
  };

  const trigger = (hold: boolean): void => {
    release();
    const before = new Set(document.getAnimations());
    onPlay();
    if (!hold) return setTime(length);
    // Effects run after paint, and some movements start from there.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        held.current = document.getAnimations().filter((animation) => !before.has(animation) && animation.timeline === document.timeline);
        for (const animation of held.current) animation.pause();
        seek(60);
      }),
    );
  };

  return (
    <div className="grid gap-5">
      <div ref={stage} className="grid min-h-40 place-items-center">
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button variant="outline" onClick={() => trigger(false)}>
          Play
        </Button>
        <Slider
          aria-label={`Moment in the movement of ${label}`}
          className="min-w-40 flex-1"
          min={0}
          max={length}
          step={5}
          value={time}
          format={{ style: 'unit', unit: 'millisecond' }}
          onPointerDownCapture={() => held.current.length === 0 && trigger(true)}
          onKeyDownCapture={(event) => event.key.startsWith('Arrow') && held.current.length === 0 && trigger(true)}
          onValueChange={(value) => seek(value as number)}
        />
        <span className="w-16 text-end text-sm text-muted-foreground tabular-nums">{time} ms</span>
      </div>
    </div>
  );
}
