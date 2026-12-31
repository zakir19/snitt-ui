# 6. Controls are cut from one block

December 2026. Accepted.

## Context

People say that everything built with components looks the same. A new palette does not change that. What gives an interface its shape is how parts are held together, and nearly every library does it the same way: boxes with borders, split by lines.

## Decision

Parts that belong together are one filled block with a 2 pixel gap sliced through it. Corners are tight at the gap and full on the outside. The chosen part comes loose: it rounds off, so state is a shape as well as a colour. Surfaces have no border. Only things you can use have a strong edge.

Ink shows where you are. Colour shows what to do.

## Why

- It works at every size, from a toggle to a page layout, and in every theme.
- It gives motion something to do. A gap can open under your finger, and a part can come loose, travel and settle.
- It helps people who do not see colour well.

## Consequences

- Neighbours have to know about each other, so groups are styled by the group (`sn-cut-x`, `sn-cut-y`).
- In forced colours fills disappear, so every filled block carries a transparent border that becomes visible there.
- The width of the cut is a theme option. At 0 the library looks conventional, and nothing breaks.
