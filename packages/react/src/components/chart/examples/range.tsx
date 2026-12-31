import { AreaGraph } from '@snitt-ui/react/chart';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { useState } from 'react';

// Ninety days up to 10 June 2026: busier towards summer, and at weekends.
const visits = Array.from({ length: 90 }, (_, at) => ({
  day: new Date(Date.UTC(2026, 2, 13 + at)).toISOString().slice(0, 10),
  visitors: 1400 + at * 14 + Math.round(260 * Math.sin(at / 5.5)) + [0, 340, 520, 80, -60, 40, -20][at % 7]!,
}));

export default function Example() {
  const [days, setDays] = useState('30');
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <SegmentedControl aria-label="Range" size="sm" value={days} onValueChange={(next) => setDays(String(next))}>
        <SegmentedControlItem value="7">7 days</SegmentedControlItem>
        <SegmentedControlItem value="30">30 days</SegmentedControlItem>
        <SegmentedControlItem value="90">90 days</SegmentedControlItem>
      </SegmentedControl>
      <AreaGraph label={`Visitors, last ${days} days`} data={visits.slice(-Number(days))} index="day" series={[{ key: 'visitors', label: 'Visitors' }]} />
    </div>
  );
}
