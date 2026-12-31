# 1. Base UI underneath, React Aria only for dates and colour

December 2026. Accepted.

## Context

Focus, dismissal, popup positioning and keyboard behaviour take years to get right. Three maintained sets of unstyled React parts exist: Base UI, Radix and React Aria.

## Decision

Build on Base UI wherever it has the behaviour. Use React Aria Components for calendars, date and time fields and the colour picker. Write our own only where neither has it: tree view, sortable, event calendar, file upload, chat.

## Why

- Base UI covers the most ground with one model for focus and popups. It is maintained by a full-time team and has a release every month. shadcn/ui made it its default in July 2026, so people will meet the same API elsewhere.
- It has no dates and no colour. React Aria is the best at both, including other calendar systems and languages.
- React Aria for everything would mean its own collection model and larger bundles for simple parts. Radix is alive but adds little that is new.

## Consequences

- Two models can meet in one place: a date picker is a React Aria calendar in a Base UI popover. We wrap both so the difference never reaches the public API.
- React Aria is an optional peer. Nobody who does not need dates installs it.
- When Base UI adds a part we wrote ourselves, we compare and usually switch. Our part names stay the same.
