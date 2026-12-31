import { DateRangePickerButton, type DateRangePickerButtonProps } from '@snitt-ui/react/date-picker';
import { addDays, type DateRange } from '@snitt-ui/react/lib/dates';
import { useState } from 'react';

// In your app: `today()` from the same module.
const today = '2026-06-18';

const presets: DateRangePickerButtonProps['presets'] = [
  { label: 'Today', value: { start: today, end: today } },
  { label: 'Last 7 days', value: { start: addDays(today, -6), end: today } },
  { label: 'Last 30 days', value: { start: addDays(today, -29), end: today } },
  { label: 'This month', value: { start: '2026-06-01', end: today } },
  { label: 'Last month', value: { start: '2026-05-01', end: '2026-05-31' } },
];

export default function SalesPeriod() {
  const [period, setPeriod] = useState<DateRange | null>({ start: addDays(today, -29), end: today });
  return (
    <DateRangePickerButton
      aria-label="Sales period"
      className="w-64"
      max={today}
      presets={presets}
      value={period}
      onValueChange={setPeriod}
    />
  );
}
