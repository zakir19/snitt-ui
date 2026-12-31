# 8. Built-in texts are data

December 2026. Accepted.

## Context

Components have small texts of their own, such as “Close” and “3 rows selected”. Our first version had two kinds: strings with places in them, and functions for texts with a number. Functions can do anything, but they cannot live in a JSON file, a translator cannot edit them, and React cannot pass them from a server component to the browser.

## Decision

Every text is a string with named places, or a set of plural forms with the names `Intl.PluralRules` uses:

```ts
{ remove: 'Remove {name}', selected: { one: '{count} row selected', other: '{count} rows selected' } }
```

`fillLabel` in `lib/labels.ts` picks the form and writes numbers the way the language does.

## Consequences

- Translations can come from any system that can store JSON, and `LocaleProvider` can stand in a server layout.
- A text cannot run code. When a sentence needs more than its values and a plural, the component gets another label.
