import { Calendar } from '@snitt-ui/react/calendar';
import { useState } from 'react';

export default function CalendarMultiple() {
  const [days, setDays] = useState(['2026-06-08', '2026-06-09', '2026-06-17']);
  return (
    <Calendar
      mode="multiple"
      aria-label="Days Noor works in the shop"
      value={days}
      onValueChange={setDays}
      footer={
        <p aria-live="polite">
          {days.length === 1 ? '1 day chosen' : `${days.length} days chosen`}
        </p>
      }
    />
  );
}
