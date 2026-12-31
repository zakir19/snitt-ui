---
title: Installation
summary: Add Snitt to a project, as a package or as copied code.
order: 2
---

You need React 19.2 or later.

## As a package

```sh
npm install @snitt/react
```

### With Tailwind CSS 4

Add one line to your stylesheet, after Tailwind itself:

```css
@import 'tailwindcss';
@import '@snitt/react/snitt.css';
```

That file brings the theme, the shared styles, and tells Tailwind where to find the classes the components use.

### Without Tailwind

Import the ready-made stylesheet once, for example in your root component:

```tsx
import '@snitt/react/styles.css';
```

It includes a small reset and every component’s styles. Your own CSS wins over it, because ours sits in cascade layers.

### Use a component

Every component has its own entry point, so you only ship what you import:

```tsx
import { Button } from '@snitt/react/button';

export function SaveOrder() {
  return <Button>Save order</Button>;
}
```

## As copied code

This uses the [shadcn CLI](https://ui.shadcn.com/docs/cli). Your project needs a `components.json`. If it has none, run `npx shadcn@latest init` first.

Tell the CLI where Snitt lives, once per project:

```sh
npx shadcn@latest registry add "@snitt=https://snitt.example/r/{name}.json"
```

That writes these lines into your `components.json`:

```json
{
  "registries": {
    "@snitt": "https://snitt.example/r/{name}.json"
  }
}
```

Then add what you need:

```sh
npx shadcn@latest add @snitt/theme @snitt/button @snitt/dialog
```

The CLI also installs `@snitt/tailwind` and imports it in your stylesheet. It is one CSS file with the springs and utilities the components share.

`@snitt/theme` holds our colours, corners and shadows. Leave it out to keep the theme you already have: the components read the same tokens as shadcn/ui, and work out the few extra ones.

Files land in `components/ui`, pieces in `components/pieces` and whole screens in `components/blocks`. Keep the first comment line in each of them. It is how [updates](updating.md) know what you started from.

## Set up the page

```tsx
import { LocaleProvider } from '@snitt/react/locale-provider';
import { ThemeProvider } from '@snitt/react/theme-provider';

export function App({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LocaleProvider locale="en-GB">{children}</LocaleProvider>
    </ThemeProvider>
  );
}
```

Both are optional. `ThemeProvider` gives you light, dark and system themes without a flash. `LocaleProvider` sets the language for dates and numbers, and the reading direction.

If your page renders on a server, add `suppressHydrationWarning` to `<html>`. The theme class is set before React starts, so the two differ on purpose.

## Optional packages

Some components need a package you install yourself. The component page says which. Most projects need none of them.

| Package | Used by |
| --- | --- |
| `react-aria-components` | Calendar, date and time fields, colour picker |
| `@tanstack/react-table`, `@tanstack/react-virtual` | Data grid, long lists |
| `recharts` | Charts |
| `marked` | Markdown |
| `react-resizable-panels` | Resizable |
| `uqr` | QR code |
