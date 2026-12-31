---
title: Updating
summary: Bring new versions into code you copied and changed.
order: 9
---

## The package

`npm update @snitt-ui/react`. Versions follow [semver](https://semver.org): fixes in patches, additions in minors, and breaking changes only in majors, each with a way to migrate. Until version 1.0 a minor can break something too. The changelog then says how to change your code, and `npm update` does not cross that line by itself.

## Copied code

Copying code is easy. Getting the next version into it is where most people give up, so we made that part work.

```sh
npx @snitt-ui/cli status
```

```text
button   0.1.0 → 0.2.0
dialog   0.1.0 → 0.2.0, edited by you
select   up to date
```

```sh
npx @snitt-ui/cli upgrade
```

Files you never touched are replaced. Files you changed are merged: we take the version you copied, what you did to it, and what we did to it, and combine the two. It is what Git does when it merges a branch.

When both sides changed the same lines, you get the familiar markers and your version is on top:

```text
<<<<<<< yours
  className="rounded-full"
=======
  className="rounded-xl"
>>>>>>> snitt 0.2.0
```

At the end it names the packages to update. One of them is `@snitt-ui/tailwind`, which holds the shared styles. It has the same version number as the components.

Add `--dry-run` to see what would happen first. Commit before you start, so you can look at the result as a diff.

## How it knows

The first comment in every copied file holds its name and version:

```ts
// snitt button 0.1.0 3f9a1c20de. Keep this line: `npx @snitt-ui/cli upgrade` reads it.
```

Every version we publish stays available, so the original is always there to compare with. If you delete the line, the file is yours and the command leaves it alone.
