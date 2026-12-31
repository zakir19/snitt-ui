import { Calendar } from '@snitt/react/calendar';
import { formatDay } from '@snitt/react/lib/dates';
import { useState } from 'react';

export default function CalendarBasic() {
  const [day, setDay] = useState<string | null>('2026-06-10');
  return (
    <div className="grid w-fit max-w-full justify-items-center gap-3">
      <Calendar aria-label="Delivery day" value={day} onValueChange={setDay} />
      <p className="text-sm text-muted-foreground">
        {day ? `Delivery on ${formatDay(day, 'en-GB', { day: 'numeric', month: 'long' })}` : 'No delivery day yet'}
      </p>
    </div>
  );
}
