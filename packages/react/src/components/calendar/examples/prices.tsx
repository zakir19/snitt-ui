import { Calendar } from '@snitt-ui/react/calendar';
import { dayOfWeek } from '@snitt-ui/react/lib/dates';

const booked = new Set(['2026-06-12', '2026-06-13', '2026-06-24']);
// Friday and Saturday nights cost more.
const price = (day: string): number => (dayOfWeek(day, 'sv-SE') === 4 || dayOfWeek(day, 'sv-SE') === 5 ? 1290 : 890);

export default function CalendarPrices() {
  return (
    <Calendar
      mode="range"
      aria-label="Cabin rental"
      min="2026-06-04"
      max="2026-08-31"
      defaultValue={{ start: '2026-06-16', end: '2026-06-19' }}
      isUnavailable={(day) => booked.has(day)}
      renderDay={price}
      footer={<p className="text-muted-foreground">Prices in kronor per night. Struck days are booked.</p>}
    />
  );
}
