# Contributing

Thank you for helping. This page is about how changes get in. How to write a component is in [`AGENTS.md`](AGENTS.md).

## Set up

You need Node 22.18 or later and pnpm 10.

```sh
pnpm install
pnpm --filter @snitt-ui/react exec playwright install chromium
pnpm workbench
```

The workbench is one long-lived server that runs tests, checks types and takes pictures. Leave it running while you work.

## Report a bug

A small example that shows the problem helps more than anything else. Say which browser, and which screen reader if you use one. Accessibility problems count as bugs.

## Suggest a component

Open an issue before you write it. We ask three things:

1. Does it take behaviour that is hard to get right? A styled box does not need to be a component.
2. Can two existing ones do it together? Then an example is better.
3. What is its motion idea?

## Change a component

1. Run `pnpm check <name>` until it passes.
2. Look at it: `pnpm shot <name>`, also with `--mobile`, `--rtl` and `--forced`.
3. Film what moves: `pnpm film <name> <example> --do click:…`. Passing tests do not mean it looks right.
4. Add a line to `CHANGELOG.md` under “Unreleased”. Write it for the person who updates.

Fixing a bug starts with a test that fails.

## Make a piece

Pieces are the easiest way in. A piece is one file with one idea, and we would love to have yours.

1. Look through the [gallery](https://snitt-ui.vercel.app/pieces) first. A piece needs an idea nobody could have guessed from another one. A new colour or direction is a prop.
2. Read [`packages/pieces/AGENTS.md`](packages/pieces/AGENTS.md). It is short.
3. Run `pnpm pieces` and leave it running. Start with `pnpm piece new text/ink-drop`, which writes the two files.
4. `pnpm piece film text/ink-drop` shows how it moves, frame by frame. `pnpm piece check text/ink-drop` tries it with a keyboard, without scripts, with less motion, on a small phone, off screen and in high contrast.
5. `pnpm piece same text/ink-drop` compares it with all others.
6. Put the film in your pull request, and say where the idea comes from.

Write your own code. We cannot take anything from collections with another licence, also not rewritten.

## What makes a change breaking

Renaming or removing a part, a prop, a token, a `data-slot` or a label. A change to the default size or to where focus goes counts too. Breaking changes wait for a major version, or for the next minor until 1.0, and come with a way to migrate.

New dependencies are rare. Each one has to earn its place in [a decision record](docs/adr/README.md).

## Release

1. Move the entries in `CHANGELOG.md` from “Unreleased” to the new version, and set the version in the `package.json` of every package that changed. `react` and `tailwind` always go together.
2. `pnpm verify` runs everything.
3. `pnpm build` writes the package, the registry and the website. The registry keeps every earlier version. Never remove one: updating copied code depends on them.
4. `node tools/check-site.mjs --release` refuses a site that still has a made-up address. `node tools/set-address.mjs` sets the real one everywhere.
5. `pnpm -r publish` sends every package with a new version to npm. Use pnpm, not npm: only pnpm swaps in the exports for the built files. Publish `@snitt-ui/tailwind` and the registry together, because copied code needs both.

Once the packages exist on npm, move this to CI with trusted publishing, so no token exists that can be stolen.
