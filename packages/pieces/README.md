# @snitt-ui/pieces

Animated parts for React, each with one idea of its own: a button that zips shut, a chart you can cut in two, birds that take your pointer for a hawk. Text, buttons, backgrounds, charts, loaders and small machines.

```sh
npm install @snitt-ui/pieces
```

```tsx
import { ZipButton } from '@snitt-ui/pieces/buttons/zip-button';

<ZipButton>Pack the order</ZipButton>;
```

- **Nothing to install beside React 19.2.** A piece brings its own CSS, so it works with Tailwind, with CSS modules and with a plain stylesheet.
- **It takes your colours** when your theme uses the names of shadcn/ui. Otherwise it follows the light or dark mode of the page.
- **It rests.** Nothing is drawn off screen or in a hidden tab, and somebody who asked for less motion gets a finished picture that stands still.
- **It works from the keyboard** wherever it works with a pointer.

[See them all, and play with them](https://snitt-ui.vercel.app/pieces). Rather own the code? Each one is a single file you can copy with the shadcn CLI. The page of a piece shows how.

MIT licence.
