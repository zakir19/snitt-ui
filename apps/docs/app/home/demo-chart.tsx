import { useState } from 'react';
import { BarGraph } from '@snitt-ui/react/chart';
import { LocaleProvider } from '@snitt-ui/react/locale-provider';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

const WEEKS = ['2026-05-04', '2026-05-11', '2026-05-18', '2026-05-25', '2026-06-01', '2026-06-08'];
const visits = {
  shop: [4200, 4600, 5100, 4800, 5600, 6100],
  search: [2100, 2300, 2250, 2600, 2900, 3100],
  letter: [900, 2100, 1200, 1100, 2500, 1500],
};
const now = WEEKS.map((week, index) => ({ week, shop: visits.shop[index]!, search: visits.search[index]!, letter: visits.letter[index]! }));
const before = WEEKS.map((week, index) => ({ week, shop: visits.shop[5 - index]! * 0.7, search: visits.search[index]! * 0.9, letter: visits.letter[5 - index]! * 1.2 }));

const series = [
  { key: 'shop', label: 'Shops' },
  { key: 'search', label: 'Search' },
  { key: 'letter', label: 'Newsletter' },
];

export function ChartDemo() {
  const [year, setYear] = useState('2026');
  return (
    <LocaleProvider locale="en-GB">
      <div className="grid gap-5">
        <SegmentedControl aria-label="Year" value={year} onValueChange={(value) => setYear(value as string)} className="justify-self-start">
          <SegmentedControlItem value="2025">2025</SegmentedControlItem>
          <SegmentedControlItem value="2026">2026</SegmentedControlItem>
        </SegmentedControl>
        <BarGraph stacked label={`Visits by week and source, ${year}`} data={year === '2026' ? now : before} index="week" series={series} height={216} />
      </div>
    </LocaleProvider>
  );
}
