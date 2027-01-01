# Changelog

Written for people who update. Versions follow [semver](https://semver.org).

## Unreleased

- **Theme:** quiet text (`--muted-foreground`) is a little darker in light and a little lighter in dark, so it is still readable in a row or a block under the pointer. It was 4.28 to 1 there, and has to be 4.5. If you copied the theme into your project, make it again.
- **Pieces:** new, `loaders/clip-chain`. A magnet lifts paperclips off a tray as progress rises, and the length of the chain shows how far it is. When the work fails, the lower half drops.

## 0.1.0, 31 December 2026

The first version. Everything is new:

- **`@snitt-ui/react`**: more than 160 components, a theme engine that makes a light and a dark theme from one colour, and the springs that move it all.
- **`@snitt-ui/pieces`**: 295 animated parts in 20 categories. One file each, and nothing to install beside React.
- **`@snitt-ui/tailwind`**: the shared styles for components you copy with the shadcn CLI.
- **`@snitt-ui/cli`**: brings updates into copied code and keeps your changes.
- 26 whole screens to copy and change.

Before 1.0, a minor version can rename or remove something. When it does, this page says how to change your code.

Not tested yet: Safari, Firefox, real phones and real screen readers. Tell us what you find.
