---
title: Theming
summary: One colour in, a complete theme out, with contrast that holds.
order: 3
---

## From one colour

```ts
import { createTheme, themeToCss } from '@snitt-ui/react/theme';

const css = themeToCss(createTheme({ brand: '#0f766e', radius: 6 }));
```

Put the result in a stylesheet that loads after `snitt.css`. The [theme builder](/themes) does the same in the browser and gives you the CSS to paste.

| Option | Values | What it changes |
| --- | --- | --- |
| `brand` | Any CSS colour | The main colour, in light and dark |
| `neutral` | `cool`, `warm`, `brand`, `none` | The tint of the greys |
| `radius` | Pixels, 10 by default | Corners. Popups, cards and dialogs scale from it |
| `cut` | Pixels, 2 by default | The gap between the parts of one control |
| `density` | `compact`, `default`, `roomy` | Heights, padding and gaps together |
| `contrast` | `standard`, `high` | `high` raises text to 7:1 and control edges to 4.5:1 |

A light yellow and a dark navy need different treatment, so the engine does not only shift lightness by a fixed amount. It moves each colour until it clears its ratio on every surface it can sit on. A brand colour that is too light to carry white text gets dark text. The tests run this for more than a thousand brand colours.

## One part of the page

```tsx
import { Theme } from '@snitt-ui/react/theme-provider';

<Theme brand="#b45309" density="compact">
  <Invoice />
</Theme>;
```

Popups open at the end of the page, so they keep the page’s own theme.

## Tokens

Components only use these, and so should you. In Tailwind they are `bg-card`, `text-muted-foreground` and so on. In CSS they are `var(--card)`.

| Token | For |
| --- | --- |
| `background`, `foreground` | The page and its text |
| `card`, `popover` | Surfaces on the page and above it |
| `muted`, `muted-foreground` | Quiet fills and quiet text |
| `block` | What parts of a control are cut from. White on the page, grey on a card |
| `secondary`, `accent` | Tracks, such as the rest of a progress bar, and the highlight in a menu |
| `border` | Quiet lines |
| `input` | The edge of anything you can type in. At least 3:1 |
| `ring` | Focus |
| `primary` | The main action, and values picked in a form |
| `success`, `warning`, `info`, `destructive` | States |

The last two rows come in five shades: `success` with `success-foreground` on it, `success-soft` with `success-ink` on it, and `success-edge` for a line that has to be seen.

`bg-block` is the one to use for your own rows, chips and quiet buttons. It looks at what it lies on, so the same component is right on the page, in a card and in a dialog:

```tsx
<ul className="sn-cut-y">
  <li className="rounded-lg bg-block p-3">Shell jacket</li>
  <li className="rounded-lg bg-block p-3">Wool socks</li>
</ul>
```

`bg-card`, `bg-popover` and `bg-background` tell it where it is. For a surface with a colour of your own, add `sn-surface`. To choose the fill on the page yourself, set `--block-page`.

## Change one component

`className` always wins over our styles:

```tsx
<Button className="rounded-full">Follow</Button>
```

Every part has a `data-slot`, so you can also reach it from CSS:

```css
[data-slot='card-title'] {
  font-family: var(--font-display);
}
```

## Coming from shadcn/ui

Token names are the same. Paste your existing theme after `snitt.css`, or leave out `@snitt-ui/theme` when you copy components, and they take on your colours. Tokens your theme does not have, such as `success`, are worked out from the ones it does. If your page is as white as your cards, blocks on it are a light grey, so they can still be seen.
