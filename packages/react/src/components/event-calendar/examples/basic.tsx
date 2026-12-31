import { useState } from 'react';
import { EventCalendar, type CalendarEvent } from '@snitt-ui/react/event-calendar';

const planned: CalendarEvent[] = [
  { id: 'fair', title: 'Outdoor fair in Åre', start: '2026-06-04', end: '2026-06-06', tone: 1 },
  { id: 'count', title: 'Stock count', start: '2026-06-08T09:00', end: '2026-06-08T12:00', tone: 4 },
  { id: 'delivery', title: 'Jacket delivery', start: '2026-06-10T07:30', end: '2026-06-10T08:30', tone: 2 },
  { id: 'maja', title: 'Maja on leave', start: '2026-06-10', end: '2026-06-16', tone: 3 },
  { id: 'fitting', title: 'Boot fitting', start: '2026-06-10T13:00', end: '2026-06-10T14:00', tone: 1 },
  { id: 'call', title: 'Supplier call', start: '2026-06-10T15:00', end: '2026-06-10T15:30', tone: 2 },
  { id: 'sale', title: 'Midsummer sale', start: '2026-06-18', end: '2026-06-23', tone: 8 },
  { id: 'aksel', title: 'Aksel trains new staff', start: '2026-06-25T10:00', end: '2026-06-25T16:00', tone: 4 },
];

export default function EventCalendarBasic() {
  const [events, setEvents] = useState(planned);
  const [chosen, setChosen] = useState<string>();
  return (
    <div className="flex w-full flex-col gap-2">
      <EventCalendar
        events={events}
        onEventsChange={setEvents}
        onEventSelect={(event) => setChosen(event.title)}
        onEventCreate={({ start, end, allDay }) =>
          setEvents((all) => [...all, { id: `new-${all.length}`, title: 'New booking', start, end, allDay, tone: 6 }])
        }
        defaultDate="2026-06-10"
        now="2026-06-10T11:20"
      />
      <p className="text-sm text-muted-foreground">{chosen ? `Chosen: ${chosen}` : 'No event chosen'}</p>
    </div>
  );
}
