import { BarGraph } from '@snitt-ui/react/chart';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { useState } from 'react';

const years = {
  '2025': [
    { month: '2025-07', orders: 612 },
    { month: '2025-08', orders: 540 },
    { month: '2025-09', orders: 708 },
    { month: '2025-10', orders: 830 },
    { month: '2025-11', orders: 1104 },
    { month: '2025-12', orders: 1388 },
  ],
  '2026': [
    { month: '2025-07', orders: 702 },
    { month: '2025-08', orders: 655 },
    { month: '2025-09', orders: 918 },
    { month: '2025-10', orders: 1015 },
    { month: '2025-11', orders: 1302 },
    { month: '2025-12', orders: 1610 },
  ],
};

export default function Example() {
  const [year, setYear] = useState<keyof typeof years>('2026');
  return (
    <div className="flex flex-col items-start gap-3">
      <SegmentedControl aria-label="Season" value={year} onValueChange={(next) => setYear(next as keyof typeof years)}>
        <SegmentedControlItem value="2025">2024/25</SegmentedControlItem>
        <SegmentedControlItem value="2026">2025/26</SegmentedControlItem>
      </SegmentedControl>
      <BarGraph label="Orders per month" data={years[year]} index="month" series={[{ key: 'orders', label: 'Orders' }]} />
    </div>
  );
}
