import { useState } from 'react';
import { EventCalendar, type CalendarEvent } from '@snitt-ui/react/event-calendar';

const shifts: CalendarEvent[] = [
  { id: 'window', title: 'Window display', start: '2026-06-08', end: '2026-06-09', tone: 8 },
  { id: 'noor', title: 'Noor at the till', start: '2026-06-08T08:00', end: '2026-06-08T13:00', tone: 1 },
  { id: 'jonas', title: 'Jonas in the warehouse', start: '2026-06-08T10:00', end: '2026-06-08T15:00', tone: 4 },
  { id: 'count', title: 'Stock count', start: '2026-06-09T09:00', end: '2026-06-09T12:00', tone: 2 },
  { id: 'fit', title: 'Boot fitting', start: '2026-06-10T13:00', end: '2026-06-10T14:00', tone: 3 },
  { id: 'call', title: 'Supplier call', start: '2026-06-10T13:30', end: '2026-06-10T14:30', tone: 2 },
  { id: 'tent', title: 'Tent workshop', start: '2026-06-10T13:30', end: '2026-06-10T16:00', tone: 1 },
  { id: 'lunch', title: 'Team lunch', start: '2026-06-11T12:00', end: '2026-06-11T13:00', tone: 4 },
  { id: 'delivery', title: 'Jacket delivery', start: '2026-06-12T07:30', end: '2026-06-12T09:00', tone: 2 },
];

export default function EventCalendarWeek() {
  const [events, setEvents] = useState(shifts);
  return (
    <EventCalendar
      events={events}
      onEventsChange={setEvents}
      onEventCreate={({ start, end, allDay }) =>
        setEvents((all) => [...all, { id: `new-${all.length}`, title: 'New shift', start, end, allDay, tone: 6 }])
      }
      defaultView="week"
      views={['week', 'day', 'agenda']}
      defaultDate="2026-06-10"
      now="2026-06-10T11:20"
    />
  );
}
