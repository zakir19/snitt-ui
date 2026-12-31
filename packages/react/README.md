# @snitt/react

React components for real products: forms, tables, dates, charts, chat and the navigation around them. Animated with springs you can interrupt, tested for accessibility, and themed from a single colour.

```sh
npm install @snitt/react
```

With Tailwind CSS 4, add one line to your stylesheet:

```css
@import 'tailwindcss';
@import '@snitt/react/snitt.css';
```

Without Tailwind, import the ready-made one: `import '@snitt/react/styles.css'`.

```tsx
import { Button } from '@snitt/react/button';

<Button>Save order</Button>;
```

Every component has an entry of its own, so you only ship what you import. Needs React 19.2 or later.

A few components need one more package, such as `recharts` for charts and `@tanstack/react-table` for the data grid. They are optional peers, and the page of the component names them.

- [Documentation](https://snitt.example/docs/introduction), also as Markdown in this package, in `docs/`. Point your coding agent there.
- [Components](https://snitt.example/components)
- Rather own the code? [Copy it with the shadcn CLI](https://snitt.example/docs/installation#as-copied-code).

MIT licence.
