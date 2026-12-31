# @snitt/tailwind

The styles behind [Snitt](https://snitt.example) components that you copied into your project with the shadcn CLI. The CLI adds this for you:

```css
@import 'tailwindcss';
@import '@snitt/tailwind';
```

It holds the shared utilities (`sn-press`, `sn-cut-x` and friends), the springs, and the keyframes of each component. Colours are not in here. They come from your theme, and the few that a shadcn theme does not have are worked out from the ones it does.

Tailwind only writes the classes you use, so the rest of the file costs nothing.

If you use the `@snitt/react` package, you do not need this one. `@snitt/react/snitt.css` has the same styles.
