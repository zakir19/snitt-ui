---
title: Browser support
summary: Which browsers get everything, and what the others miss.
order: 11
---

| Browser | From version |
| --- | --- |
| Chrome and Edge | 120 |
| Safari, on Mac and iPhone | 17.5 |
| Firefox | 129 |

The first of these is from December 2023, the last from August 2024. They are the first versions with everything the components rely on: cascade layers, container queries, `:has()`, `color-mix()`, nesting, `linear()` curves and `@starting-style`. Tailwind CSS 4 asks for nearly the same.

The numbers come from published browser data. Our own tests run in the current Chromium, so an older version, Safari or Firefox can still surprise us. Tell us when it does.

## Better where it can be

Newer features are used when they are there. Without them you lose a detail, not a function:

| Feature | Without it |
| --- | --- |
| View transitions | The theme changes at once instead of wiping across |
| `field-sizing` | A growing text field is measured by a small script |
| Scroll-driven animation | Scroll progress is worked out by a small script |
| Eyedropper | The colour picker does not show the button |

## React and TypeScript

React 19.2 or later. The types are tested with the current TypeScript version. Components without state have no `'use client'` line, so they render on the server and send no JavaScript.
