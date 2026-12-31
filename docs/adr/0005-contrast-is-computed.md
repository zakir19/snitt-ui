# 5. The theme engine computes contrast

December 2026. Accepted.

## Context

Themes made by hand pass a contrast check for the colours someone tried. Give them another brand colour, or the other mode, and text on a button becomes unreadable.

## Decision

A theme starts from one brand colour. The engine moves the lightness of each token, as little as it can, until it clears its WCAG ratio on every surface it may sit on. Tokens come in roles rather than numbers: a solid fill and the text on it, a soft fill and the text on it, a line that has to be seen.

## Why

Roles let us state what has to be true, and then test it. A scale from 50 to 950 cannot say which step is safe on which.

## Consequences

- A component that uses tokens as intended has enough contrast by construction. That is why the lint rules forbid other colours and lighter text through opacity.
- A brand colour can come out slightly darker or lighter than the one given. The builder shows both.
- Chart colours are a fixed list, chosen for colour blindness, and do not follow the brand.
