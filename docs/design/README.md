# Design

What makes something look and move like Snitt. The short rules are in [`AGENTS.md`](../../AGENTS.md); this is the reasoning.

- [Motion](motion.md): springs, rules, and the one idea each component has
- [The home page](home.md): its idea, its sections and what it may claim
- [Being found](search.md): how pages are named for search engines, and which searches to win

## Cut, not ruled

Most component libraries hold parts together with boxes and lines. Snitt holds them together by cutting them from one block. A thin gap says “these are separate”. The shared outline says “these belong together”. No line is needed for either.

```
 one block            cut                  chosen part comes loose
╭──────────────╮     ╭────┐┌────┐┌────╮    ╭────┐╭────╮┌────╮
│              │  →  │    ││    ││    │ →  │    ││    ││    │
╰──────────────╯     ╰────┘└────┘└────╯    ╰────┘╰────╯└────╯
```

Three things follow:

- **Corners carry meaning.** Tight at a cut, full on the outside, and fully round on the part that is chosen, held or open. Never round something off on hover.
- **The gap can move.** It opens a little when you press next to it, and more when a part comes loose.
- **Size does not matter.** A toggle, a table selection, a stack of toasts and a page layout follow the same rule.

## Blocks stand out from what they lie on

A page is grey and a card is white, so one fixed grey cannot do for both. It turns muddy on the page or disappears on the card. In Snitt a surface tells what is inside it what blocks are made of:

```
 on the page            on a card                 inside a grey block
 white pieces           grey pieces               white pieces again
```

You write `bg-block` and it is right wherever the component ends up. The reasoning is in [decision 10](../adr/0010-blocks-know-where-they-lie.md).

## Chosen is solid

Something you picked is filled with the brand colour, all of it when it is small: a day, a tag, a row in a list. When it is large, only its front fills, the piece that holds the tick. A row of pale blue boxes says “perhaps”. A solid one says “this”.

## What has an edge

A strong edge means you can use it: a field, an outline button, a checkbox. It clears 3:1 against the page, in both modes. Surfaces have no edge. A card is white on a grey page, and that is enough.

This also keeps us honest about clutter. When a screen has edges everywhere, it asks for too much at once.

## Two colours with a job

**Ink**, the text colour used as a fill, marks where you are: the current tab, the current page, the open item.

**The brand colour** marks what to do, and values chosen in a form: the main button, a ticked box, a picked date.

Keeping them apart means the one coloured button on a page is easy to find, even next to a sidebar and a row of tabs.

## Quiet by default

- One main button in each view.
- No gradients, glows, glass, tinted icon tiles or uppercase labels. They are the marks of a generated page, and none of them says anything.
- Icons help someone find or understand something. Otherwise leave them out.
- White space separates groups. Put more of it between groups than inside them.

## Type

Components take the font of the page. On our own site that is Schibsted Grotesk, made for a Scandinavian newsroom: open shapes, clear numerals, some character without being loud.

Text in controls is 14 pixels, with 16 in fields on touch screens, because phones zoom into anything smaller. Numbers that line up or change use tabular figures.

## Dark is its own theme

Dark is not light turned around. Surfaces get lighter as they come closer, colours lose some strength, and shadows get a hairline because a soft shadow cannot be seen on black. The [theme engine](../adr/0005-contrast-is-computed.md) works out both from the same input.
