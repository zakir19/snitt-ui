import { EventCalendar, EventCalendarContent, type CalendarEvent } from '@snitt-ui/react/event-calendar';

const hours: CalendarEvent[] = [
  { id: 'open', title: 'Shop open', start: '2026-06-10T10:00', end: '2026-06-10T18:00', tone: 4 },
  { id: 'repairs', title: 'Repair drop off', start: '2026-06-10T11:00', end: '2026-06-10T13:00', tone: 2 },
  { id: 'talk', title: 'Talk on layering', start: '2026-06-10T16:00', end: '2026-06-10T17:00', tone: 1 },
];

export default function EventCalendarReadOnly() {
  return (
    <EventCalendar defaultEvents={hours} defaultView="day" defaultDate="2026-06-10" readOnly className="w-full max-w-md">
      <EventCalendarContent />
    </EventCalendar>
  );
}
