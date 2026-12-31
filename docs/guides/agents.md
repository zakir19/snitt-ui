---
title: Coding agents
summary: Give an agent the real props, so it stops making them up.
order: 10
---

Coding agents know shadcn/ui well, so Snitt uses the same part names and tokens. For everything else, let them read the documentation that matches your version.

## In your project

The package brings its own documentation as Markdown. Add this to your `AGENTS.md` or `CLAUDE.md`:

```md
## UI

This project uses Snitt. Before you use a component, read its page in
`node_modules/@snitt-ui/react/docs/components/<name>.md`. The list is in
`node_modules/@snitt-ui/react/docs/README.md`. Do not guess props.

- Import each component from its own entry: `@snitt-ui/react/button`.
- Use token colours only: `bg-card`, `text-muted-foreground`. No hex values, no `dark:`.
- Dates are text: `'2026-06-10'`.
- One primary button per view. Icon-only buttons need an `aria-label`.
```

Because the files are on disk, this also works offline, and it never describes a version you do not have.

## On the web

- [`/llms.txt`](/llms.txt) lists every component with one sentence each.
- [`/llms-full.txt`](/llms-full.txt) has everything in one file.
- Add `.md` to the address of any component page to get it as Markdown.

## With the shadcn MCP server

Snitt is an ordinary shadcn registry. With the registry in your `components.json`, an agent connected to the [shadcn MCP server](https://ui.shadcn.com/docs/mcp) can search it and add components from it.
