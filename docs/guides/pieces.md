---
title: Pieces
summary: Animated styles you add one at a time, and what to know before you do.
order: 4.5
---

Pieces are a second collection beside the components. A piece has one idea: a button that zips shut, a chart you can cut, a field of reeds in the wind. There is a [gallery](/pieces) with all of them.

## Add one

Copy the code into your project. The first time, [tell the CLI where Snitt lives](installation.md#as-copied-code).

```sh
npx shadcn@latest add @snitt-ui/zip-button
```

Or install all of them. Only what you import ends up in your app:

```sh
npm install @snitt-ui/pieces
```

```tsx
import { ZipButton } from '@snitt-ui/pieces/buttons/zip-button';
```

A piece needs React 19.2 and nothing else. It brings its own CSS, so it works with Tailwind, with CSS modules and with a plain stylesheet.

## Make it yours

Colours come from your theme when it uses the names of shadcn/ui, such as `--primary` and `--foreground`. Without a theme a piece follows the light or dark mode of the page.

You can also set the colours of a single piece:

```css
.sp {
  --sp-tone: #0a7d4f;
}
```

A class on the piece wins over its own CSS, also a Tailwind class.

## Quiet and loud

Every piece is marked. Quiet ones are fine in a product that people use all day. Loud ones are for a page that has to be remembered. One loud piece on a screen is a statement. Three are noise.

## What is taken care of

- Nothing is drawn while it is off screen or in a hidden tab.
- Someone who asked their system for less motion sees a finished picture that stands still.
- What works with a pointer also works with a keyboard.
- Text cut into letters is still read as one sentence.
- All shaders on a page share one WebGL context, so there is no limit to how many you can use.

## What is left to you

- **A pause button.** As soon as something moves by itself for more than five seconds, people need a way to stop it. `PauseMotion` from `@snitt-ui/pieces/kit/pause` is one. It sets `data-motion="paused"` on the page, and every piece listens. You can also set that on a single section.
- **Text on a moving background.** Our backgrounds stay calm behind text, but check the contrast with your own colours.
- **A strict content security policy.** The CSS is an inline style. Allow `style-src 'unsafe-inline'`, or put the CSS of the pieces you use in your own stylesheet.
