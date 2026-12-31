# @snitt-ui/react

React components for real products: forms, tables, dates, charts, chat and the navigation around them. Animated with springs you can interrupt, tested for accessibility, and themed from a single colour.

```sh
npm install @snitt-ui/react
```

With Tailwind CSS 4, add one line to your stylesheet:

```css
@import 'tailwindcss';
@import '@snitt-ui/react/snitt.css';
```

Without Tailwind, import the ready-made one: `import '@snitt-ui/react/styles.css'`.

```tsx
import { Button } from '@snitt-ui/react/button';

<Button>Save order</Button>;
```

Every component has an entry of its own, so you only ship what you import. Needs React 19.2 or later.

A few components need one more package, such as `recharts` for charts and `@tanstack/react-table` for the data grid. They are optional peers, and the page of the component names them.

- [Documentation](https://snitt-ui.vercel.app/docs/introduction), also as Markdown in this package, in `docs/`. Point your coding agent there.
- [Components](https://snitt-ui.vercel.app/components)
- Rather own the code? [Copy it with the shadcn CLI](https://snitt-ui.vercel.app/docs/installation#as-copied-code).

MIT licence.
