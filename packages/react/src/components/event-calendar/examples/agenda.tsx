import { EventCalendar, type CalendarEvent } from '@snitt-ui/react/event-calendar';

const planned: CalendarEvent[] = [
  { id: 'fair', title: 'Outdoor fair in Åre', start: '2026-06-04', end: '2026-06-06', tone: 1 },
  { id: 'count', title: 'Stock count', start: '2026-06-08T09:00', end: '2026-06-08T12:00', tone: 4 },
  { id: 'delivery', title: 'Jacket delivery', start: '2026-06-08T13:00', end: '2026-06-08T14:00', tone: 2 },
  { id: 'aksel', title: 'Aksel trains new staff', start: '2026-06-25T10:00', end: '2026-06-25T16:00', tone: 3 },
];

export default function EventCalendarAgenda() {
  return <EventCalendar defaultEvents={planned} defaultView="agenda" views={['agenda']} defaultDate="2026-06-01" readOnly />;
}
