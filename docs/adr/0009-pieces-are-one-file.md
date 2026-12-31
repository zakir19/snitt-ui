# 9. Pieces are one file each and bring their own styles

December 2026. Accepted.

## Context

People do not only want a calm component library. They also look for text effects, backgrounds, small machines and charts they have not seen before. React Bits, the best known collection, has 240 of them and 55,000 stars. We read what its users struggle with: four versions of every component that drift apart, WebGL contexts that run out, processors that run hot, set-up for Tailwind that breaks between versions, and a licence that forbids passing the code on.

These things do not fit in `@snitt-ui/react`. They loop, glow and fill the screen, and our design rules say no to all three.

## Decision

A second package, `@snitt-ui/pieces`, with a contract of its own in `packages/pieces/AGENTS.md`.

- **One file per piece**, in TypeScript, using only React and a small kit next to it. No animation library, no WebGL library, no chart library.
- **Plain CSS inside the file**, put in the head by React with `<style href precedence>`. It sits in the `components` layer, so a Tailwind class on a piece still wins. No set-up, no build step, no second version for people without Tailwind.
- **One WebGL context for all shaders on a page.** Each shader draws in turn and copies its picture to a canvas of its own.
- **One loop for everything that needs frames.** It stops off screen, in a hidden tab, with `data-motion="paused"` and when the system asks for less motion.
- **Different means different behaviour.** Colour, speed and direction are props. A script compares the code of all pieces, and people compare the films.

## Why

- One version cannot drift from itself.
- A file you can read from top to bottom is one you dare to change.
- The kit carries what is easy to get wrong. A piece only holds its idea.

## Consequences

- A strict content security policy has to allow inline styles, or give React a nonce.
- React 19.2 is the oldest version that works.
- We never look at the code of other collections while building ours. React Bits and Animate UI carry the Commons Clause and Aceternity UI has its own licence.
- Names are shared with the components in one registry, so the builder refuses a name that is taken.
