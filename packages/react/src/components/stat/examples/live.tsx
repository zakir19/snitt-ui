import { Button } from '@snitt-ui/react/button';
import { Stat, StatDelta, StatLabel, StatValue } from '@snitt-ui/react/stat';
import { useState } from 'react';

const days = [
  { visitors: 1284, change: 0.08 },
  { visitors: 1109, change: -0.136 },
  { visitors: 1530, change: 0.38 },
];

export default function StatLive() {
  const [index, setIndex] = useState(0);
  const day = days[index % days.length]!;
  return (
    <div className="flex w-full max-w-xs flex-col items-start gap-3">
      <Stat className="w-full">
        <StatLabel>Visitors in the shop</StatLabel>
        <StatValue value={day.visitors} />
        <StatDelta value={day.change}>since last week</StatDelta>
      </Stat>
      <Button variant="outline" size="sm" onClick={() => setIndex(index + 1)}>
        Next day
      </Button>
    </div>
  );
}
