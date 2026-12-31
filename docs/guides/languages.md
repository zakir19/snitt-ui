---
title: Languages and directions
summary: Translate built-in texts, format for the reader, and mirror the layout.
order: 6
---

```tsx
import { LocaleProvider } from '@snitt-ui/react/locale-provider';

<LocaleProvider locale="sv-SE" labels={{ dialog: { close: 'Stäng' }, pagination: { next: 'Nästa sida' } }}>
  <App />
</LocaleProvider>;
```

Set the same language on the page itself: `<html lang="sv-SE">`.

## Why there is no automatic language

Without a provider, components use `en-US`. They do not read the browser’s language, because the server cannot know it. The page would be rendered in one language, then change to another as it loads.

## Built-in texts

Most text comes from you. The rest is small: “Close”, “Next page”, “3 of 12 selected”. `labels` replaces them, by component and name. They are plain data, so your translations can live in a JSON file and come from the server.

A text with a value in it has a named place, such as `'Ta bort {name}'`. A text that counts takes the plural forms of your language, and the right one is chosen for you:

```tsx
const labels = {
  'action-bar': {
    selected: { one: '{count} rad vald', other: '{count} rader valda' },
  },
};
```

The names of the forms are the ones from [`Intl.PluralRules`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules): `zero`, `one`, `two`, `few`, `many` and `other`. Only `other` is required.

You can also pass `labels` to a single component. The names are in the props table of each one.

## Numbers and dates

Everything a component formats follows the locale: decimal commas, currencies, month names, the first day of the week, and the order of a date field.

## Right to left

The direction follows from the language, so `ar`, `fa`, `he` and `ur` mirror by themselves. Set `dir="rtl"` on `<html>` as well. Layout, arrows, sliders and swipes all turn around. Numbers, code and media controls do not, because they read the same way everywhere.
