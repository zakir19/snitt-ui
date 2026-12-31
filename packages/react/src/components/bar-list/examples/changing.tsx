import { BarList } from '@snitt-ui/react/bar-list';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { useState } from 'react';

const periods = {
  week: { Stockholm: 48200, Gothenburg: 39100, Malmö: 22800, Uppsala: 17400, Umeå: 9100 },
  month: { Stockholm: 201400, Gothenburg: 148900, Malmö: 96100, Uppsala: 103500, Umeå: 71300 },
};

export default function Example() {
  const [period, setPeriod] = useState<keyof typeof periods>('week');
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-start gap-3">
      <SegmentedControl aria-label="Period" value={period} onValueChange={(next) => setPeriod(next as keyof typeof periods)}>
        <SegmentedControlItem value="week">This week</SegmentedControlItem>
        <SegmentedControlItem value="month">This month</SegmentedControlItem>
      </SegmentedControl>
      <BarList
        aria-label="Sales by store"
        role="group"
        format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
        data={Object.entries(periods[period]).map(([name, value]) => ({ name, value }))}
      />
    </div>
  );
}
