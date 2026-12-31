import { Timer, TimerDisplay, TimerReset, TimerSegments, TimerToggle } from '@snitt-ui/react/countdown';

export default function PackingTimer() {
  return (
    <Timer duration={90} className="max-w-72">
      <TimerDisplay />
      <TimerSegments count={30} />
      <div className="flex gap-2">
        <TimerToggle />
        <TimerReset />
      </div>
    </Timer>
  );
}
