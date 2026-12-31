# 3. Dates are ISO text in the public API

December 2026. Accepted.

## Context

Date components usually take a `Date`. That is a moment in time, so a calendar day becomes the day before for people west of Greenwich, or after a round trip through JSON. It is one of the most common bugs in web apps. React Aria uses its own immutable classes, which are correct but have to be learned and converted.

## Decision

A day is `'2026-06-10'`, a time is `'14:30'`, both together without a zone are `'2026-06-10T14:30'`. Conversion to React Aria’s classes happens inside. `lib/dates.ts` has the helpers people need.

## Why

Text sorts, compares, serialises and goes into a form or a database column unchanged. It cannot shift. `Temporal.PlainDate` would be the right type, but it only reached all browsers this year, and its text form is the same, so we can accept it later.

## Consequences

- TypeScript cannot tell a day from another string. We check at the edge and throw with a hint.
- Code that needs a `Date` calls `toDate()`. It returns the start of the local day, and its name says what it does.
