import { RelativeTime } from '@snitt-ui/react/relative-time';

// A fixed "now" keeps the example the same every day. Leave it out in your app.
const now = '2026-06-10T14:00:00Z';

const events = [
  { id: 1, what: 'Aksel Berg packed order 1042', at: '2026-06-10T13:59:40Z' },
  { id: 2, what: 'Noor Haddad answered a question', at: '2026-06-10T13:48:00Z' },
  { id: 3, what: 'Jonas Ek changed the stock of Fjäll parka', at: '2026-06-10T09:00:00Z' },
  { id: 4, what: 'Invoice 2026-118 was paid', at: '2026-06-09T11:00:00Z' },
  { id: 5, what: 'The autumn delivery is due', at: '2026-09-01T08:00:00Z' },
];

export default function Activity() {
  return (
    <ul className="grid w-full max-w-md gap-3 text-sm">
      {events.map((event) => (
        <li key={event.id} className="flex items-baseline justify-between gap-4">
          <span className="min-w-0">{event.what}</span>
          <RelativeTime date={event.at} now={now} className="shrink-0 text-muted-foreground" />
        </li>
      ))}
    </ul>
  );
}
