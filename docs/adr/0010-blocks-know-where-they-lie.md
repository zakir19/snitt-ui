# 10. A block takes its fill from the surface it lies on

December 2026. Accepted. Builds on [decision 6](0006-cut-not-ruled.md).

## Context

Every part we cut was filled with one grey, `secondary`. On a white card that is right. On the grey page it was grey on grey: lists, tabs and secondary buttons looked washed out, and a whole screen of them looked unfinished. To make up for it, chosen things had a pale tint of the brand colour, which is the look every generated interface has.

## Decision

- Parts are filled with `bg-block`. A surface decides what that is for everything inside it. `bg-card`, `bg-popover`, `sn-well` and `sn-popup` make it grey. The page and `bg-background` make it white. Inside a block it turns the other way once more.
- A surface passes on a number, 0 for the page and 1 for a card, and not a colour. The colour is worked out by the block itself, from the theme it is in.
- The page is a little darker than before, and in dark mode closer to black, so that a white piece on it can be seen for what it is.
- Chosen things are solid. The pale fills stay in the theme for text that needs a mark behind it and for code diffs.

## Why

- A component does not know where somebody will put it. Now it does not have to.
- It is two CSS variables and no JavaScript, so it also works in components that render on the server, and in a part of the page with a theme of its own.
- The theme engine already checks text and marks on every surface, so nothing new has to be measured. It now checks coloured text on `secondary` and `accent` too.

## Consequences

- In a theme where the page is as white as its cards, such as the one that comes with shadcn/ui, a white block could not be seen. There the fill on the page is a light grey, worked out from `--background`. `--block-page` sets it by hand.
- This needs relative colours in CSS, which browsers have had since 2024.
- Three blocks deep, a block has the same fill as the one it lies on. We have not needed that. If you do, set `--block-on` yourself.
