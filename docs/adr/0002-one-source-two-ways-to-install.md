# 2. One source, installed as a package or copied

December 2026. Accepted.

## Context

Some teams want a version number. Others want the code. Copying has won a lot of ground since 2023, and its biggest complaint is that there is no way to get updates.

## Decision

Components live once in `packages/react/src`. The npm package is compiled from there. The registry is generated from there. Every copied file starts with a comment that holds its name, version and a hash, and every published version stays available in the registry. `@snitt-ui/cli upgrade` uses that for a three-way merge.

## Why

- Two sources would drift within a month.
- A three-way merge needs the original. Keeping old versions online is the cheapest way to have it, and needs no lock file in someone’s project.
- We did not write our own way to add components. The shadcn CLI does that, and people have it.

## Consequences

- Source files have to be good to read, because people own them. That rules out clever shared abstractions.
- Each component stays in one file where that is reasonable.
- A published version of the registry is never changed or removed.
- Shared CSS cannot be merged file by file. It comes from a small package instead, see [decision 7](0007-styles-of-copied-components.md).
