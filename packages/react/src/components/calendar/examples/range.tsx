import { Calendar } from '@snitt-ui/react/calendar';

export default function CalendarRange() {
  return (
    <Calendar
      mode="range"
      months={2}
      aria-label="Shop holiday"
      defaultValue={{ start: '2026-06-22', end: '2026-07-08' }}
      defaultMonth="2026-06-22"
    />
  );
}
