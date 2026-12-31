# @snitt-ui/cli

Keeps the [Snitt](https://snitt-ui.vercel.app) components you copied up to date, without losing your changes.

```sh
npx @snitt-ui/cli status      # what is outdated, and what you changed
npx @snitt-ui/cli upgrade     # bring in updates and keep your changes
```

Files you never touched are replaced. Files you changed are merged, the way Git merges a branch: the version you copied, what you did to it, and what we did to it. Where both sides changed the same lines you get the familiar markers, with your version on top.

Add `--dry-run` to see what would happen first, and commit before you start.

To add a component, use the shadcn CLI: `npx shadcn@latest add @snitt-ui/button`. [How updating works](https://snitt-ui.vercel.app/docs/updating).

MIT licence.
