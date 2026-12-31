---
title: Dates
summary: Why dates are text here, and how to work with them.
order: 7
---

A day is text:

```tsx
const [day, setDay] = useState<string | null>('2026-06-10');

<DatePicker value={day} onValueChange={setDay} />;
```

`null` means that no day is chosen.

## Why not `Date`

A JavaScript `Date` is a moment, not a day. `new Date('2026-06-10')` is midnight in London, which is still the evening of 9 June in New York. Turn it into JSON and back in the wrong place and an order moves by a day. Most date bugs in web apps are this one.

`'2026-06-10'` is the same day for everyone. It sorts, compares with `<`, and goes into forms, JSON and a database `date` column as it is.

| Value | Looks like |
| --- | --- |
| A day | `2026-06-10` |
| A time | `14:30` |
| Both, without a zone | `2026-06-10T14:30` |
| A range of days | `{ start: '2026-06-10', end: '2026-06-18' }`, both included |

## Helpers

```ts
import { addDays, daysBetween, formatDay, today } from '@snitt-ui/react/lib/dates';

addDays('2026-12-31', 1); // '2027-01-01'
daysBetween('2026-06-10', '2026-06-18'); // 8
formatDay('2026-06-10', 'en-GB'); // '10 Jun 2026'
```

`today()` uses the browser’s time zone. On a server, name the zone: `today('Europe/Stockholm')`. The server is somewhere else, and for part of the day its answer is different.

## When you do need a moment

A meeting between two countries is a moment, and needs a zone. Store it the way your backend does, usually in UTC, and turn it into a local day and time before you show it in a field. `fromDate(date)` gives the local day of a `Date`, and `toDate(day)` gives the start of that day.
