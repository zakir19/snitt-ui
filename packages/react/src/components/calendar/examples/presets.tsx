import { Calendar, type CalendarPreset } from '@snitt-ui/react/calendar';
import { addDays } from '@snitt-ui/react/lib/dates';
import { useState } from 'react';

export default function CalendarPresets() {
  // In your app: `today()` from the same module.
  const today = '2026-06-18';
  const [period, setPeriod] = useState<{ start: string; end: string } | null>(null);
  const presets: CalendarPreset<'range'>[] = [
    { label: 'Today', value: { start: today, end: today } },
    { label: 'Last 7 days', value: { start: addDays(today, -6), end: today } },
    { label: 'Last 30 days', value: { start: addDays(today, -29), end: today } },
    { label: 'This month', value: { start: '2026-06-01', end: today } },
    { label: 'Last month', value: { start: '2026-05-01', end: '2026-05-31' } },
  ];
  return (
    <Calendar
      mode="range"
      aria-label="Sales period"
      max={today}
      defaultMonth={today}
      presets={presets}
      value={period}
      onValueChange={setPeriod}
    />
  );
}
