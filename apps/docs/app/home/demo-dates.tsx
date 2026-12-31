import { Calendar } from '@snitt-ui/react/calendar';

export function DatesDemo() {
  return <Calendar mode="range" aria-label="Shop holiday" defaultValue={{ start: '2026-06-16', end: '2026-06-25' }} defaultMonth="2026-06-16" />;
}
