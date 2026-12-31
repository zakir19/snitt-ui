# Snitt

<img src="docs/home.jpg" width="900" alt="The home page of Snitt: React components cut from one block. Below it a small shop in a window, with mountains at dusk behind it.">

React components for real products, cut from one block. Forms, tables, dates, charts, chat and the navigation around them, animated with springs you can interrupt, and themed from a single colour.

```sh
# install the package
npm install @snitt-ui/react

# or copy the code into your project. The first line is for the first time only
npx shadcn@latest registry add "@snitt-ui=https://snitt-ui.vercel.app/r/{name}.json"
npx shadcn@latest add @snitt-ui/button
```

```tsx
import { Button } from '@snitt-ui/react/button';

<Button>Save order</Button>;
```

Needs React 19.2. Works with Tailwind CSS 4, or with the ready-made stylesheet if you do not use Tailwind.

## Two collections

**Components** (`@snitt-ui/react`) are what you build a product with: quiet, accessible, tested.

**Pieces** (`@snitt-ui/pieces`) are for the moments people remember: text, buttons, backgrounds, charts, loaders and small machines, each with an idea of its own. Every piece is one file that needs nothing but React.

```sh
npx shadcn@latest add @snitt-ui/zip-button
```

```tsx
import { ZipButton } from '@snitt-ui/pieces/buttons/zip-button';

<ZipButton>Pack the order</ZipButton>;
```

## Why another library

- **It covers the hard ones.** Data grid, date ranges, tree view, sortable lists, uploads, steppers, event calendar and agent interfaces come with it, under the same names and tokens as the buttons.
- **It moves well.** Menus unfold from the button you pressed. A choice slides to its new place and text changes colour exactly at its edge. No animation library is needed.
- **One colour makes a theme.** The engine moves every colour until it is readable on every surface it can sit on, in light and dark.
- **Copied code can be updated.** `npx @snitt-ui/cli upgrade` merges a new version with your changes.
- **It says what is not tested**, too. See [accessibility](docs/guides/accessibility.md).

## In this repository

| Folder | What is in it |
| --- | --- |
| [`packages/react`](packages/react) | The components, hooks, theme engine and motion kit |
| [`packages/pieces`](packages/pieces) | The pieces, and the small kit they share |
| [`packages/tailwind`](packages/tailwind) | The shared styles for copied components. Generated from `packages/react` |
| [`packages/cli`](packages/cli) | `status` and `upgrade` for copied components |
| [`apps/docs`](apps/docs) | The website. It is generated from the component folders |
| [`docs/guides`](docs/guides) | Guides, also shown on the website and shipped in the package |
| [`docs/design`](docs/design) | How it should look and move |
| [`docs/adr`](docs/adr) | Decisions that are expensive to change, and why we made them |
| [`docs/research`](docs/research) | What we learned about the market before starting |

## Work on it

```sh
pnpm install
pnpm workbench        # leave this running
pnpm check button     # house rules, types and tests for one component
pnpm run docs         # the website, on localhost

pnpm pieces           # leave this running to work on pieces
pnpm piece check buttons/zip-button
pnpm piece film buttons/zip-button
```

Read [`AGENTS.md`](AGENTS.md) before you change a component, and [`packages/pieces/AGENTS.md`](packages/pieces/AGENTS.md) before you make a piece, whether you are a person or a coding agent. [`CONTRIBUTING.md`](CONTRIBUTING.md) has the rest.

## Licence

[MIT](LICENSE), for all of it. There is no paid tier.
