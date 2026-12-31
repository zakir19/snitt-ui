---
title: Introduction
summary: What Snitt is, what it is good at, and when to pick something else.
order: 1
---

Snitt is a library of React components for real products: forms, tables, dates, charts, chat, and the navigation around them. You install it as a package or copy the code into your project. Both come from the same source.

The name is from the Swedish *gränssnitt*, interface. Taken apart it says “border cut”, and that is how the components look: a control is one block with a thin gap sliced through it. The part you choose comes loose from the rest.

## What you get

- **All of it in one place.** Date ranges, data grids, tree views, uploads, steppers and agent interfaces are here next to the buttons, and they share the same names, tokens and behaviour.
- **Movement that means something.** Menus unfold from the button you pressed. A choice slides to its new place, and text changes colour exactly at its edge. Every movement is a spring you can interrupt. See [motion](motion.md).
- **A theme from one colour.** Give it your brand colour and it works out light and dark, and moves every text and control colour until it is readable. See [theming](theming.md).
- **Updates for code you copied.** Copied files remember their version, so a later version can be merged with your changes. See [updating](updating.md).
- **Accessibility that is tested.** Every example is checked in a real browser, in both modes, on a narrow screen and in both reading directions. We also say what is not covered. See [accessibility](accessibility.md).

## Which way to install

| | Package | Copied code |
| --- | --- | --- |
| Good for | Teams that want updates with a version number | Teams that want to change how components work |
| Changing the look | Theme, `className` | Anything |
| Updating | `npm update` | `npx @snitt-ui/cli upgrade`, which merges |

You can mix them. Many projects use the package and copy the two or three components they want to rebuild.

## When to pick something else

- You are on React 18 or older. Snitt needs React 19.2.
- You support browsers from before 2024. See [browser support](browser-support.md).
- You want no visual opinion at all. Then use [Base UI](https://base-ui.com) directly. It does the hard work under most components here.

## What it is built on

[Base UI](https://base-ui.com) for focus, popups and keyboard behaviour. [React Aria](https://react-aria.adobe.com) for calendars, date fields and colour. [TanStack Table](https://tanstack.com/table) for the data grid, and [Recharts](https://recharts.org) for charts. The last three are optional: you only install them when you use a component that needs them.
