import { Countdown } from '@snitt-ui/react/countdown';

// A fixed "now" keeps the example still. Leave it out in your app.
const now = '2026-06-10T14:00:00Z';

export default function Sizes() {
  return (
    <div className="grid justify-items-start gap-4">
      <Countdown to="2026-06-10T17:25:09Z" now={now} units={['hours', 'minutes', 'seconds']} size="lg" aria-label="Until the courier" />
      <Countdown to="2026-06-24T00:00:00Z" now={now} units={['days', 'hours']} aria-label="Until the autumn delivery" />
      <Countdown to="2026-06-10T13:00:00Z" now={now} size="sm" aria-label="Time left of the early offer" />
    </div>
  );
}
