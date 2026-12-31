# 7. The styles of copied components come from a package

December 2026. Accepted.

## Context

A copied component needs more than its own file: shared utilities such as `sn-press`, the springs, and keyframes. The registry can carry CSS, and the shadcn CLI writes it into the project’s stylesheet. We tried it in an empty project. Two things went wrong.

- The CLI takes nested rules apart. A selector inside a media query came out as invalid CSS, and the build failed.
- Four components added almost 900 lines to someone’s `index.css`. Nobody could tell which lines were theirs, and there was no way to update ours.

## Decision

`@snitt-ui/tailwind` is a package with one CSS file: everything the components share, without colours. The `core` item in the registry installs it and adds `@import '@snitt-ui/tailwind'`. Every component depends on `core`, so this happens by itself.

Colours stay out. They belong to the project’s theme, and `@snitt-ui/theme` writes ours there for people who want them.

## Why

- shadcn/ui does the same with its own shared CSS, so it is a familiar step.
- An ordinary update of a package brings ordinary updates of the styles.
- The file is plain Tailwind CSS. Defining a utility with the same name after the import replaces ours.

## Consequences

- Copied components have one Snitt package as a dependency. It has no JavaScript.
- Components and styles have the same version number, and `@snitt-ui/cli upgrade` names the one to install.
