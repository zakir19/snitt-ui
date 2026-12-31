import { Countdown } from '@snitt-ui/react/countdown';
import { useState } from 'react';

export default function SaleEnds() {
  // Fixed once, so the example always has a few days to go. Your app has a real date.
  const [end] = useState(() => Date.now() + 3 * 86_400_000 + 4 * 3_600_000);
  return (
    <div className="grid justify-items-start gap-2">
      <p className="text-sm font-medium">The summer sale ends in</p>
      <Countdown to={end} size="sm" aria-label="Time left of the summer sale" />
    </div>
  );
}
