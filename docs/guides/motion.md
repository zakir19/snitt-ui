---
title: Motion
summary: How things move, how to change it, and the parts you can use yourself.
order: 4
---

Movement in Snitt answers one question: what just happened? A part responds the moment you press it, comes loose, travels and settles. Menus open out of the control you used and fold back into it. Nothing moves that nobody moved.

## Five springs

Every movement uses one of these. Each is a CSS variable that holds a time and a curve, so it works in any transition:

```css
.panel {
  transition: translate var(--spring-move);
}
```

| Spring | For |
| --- | --- |
| `--spring-press` | A control answering a finger |
| `--spring-move` | Something sliding to a new place |
| `--spring-pop` | Something small arriving, such as a tick or a menu |
| `--spring-settle` | Something large arriving, such as a dialog |
| `--spring-loose` | A part coming loose, and the rare moment of success |

They run in the browser’s own animation engine. There is no animation library to install.

## Quick when it matters

- Typing never animates.
- A menu opened from the keyboard is there at once.
- A highlight glides under the pointer and jumps under the arrow keys.
- Leaving is faster than arriving.
- No action waits for an animation, and everything can be interrupted. If you change your mind halfway, the movement turns around from where it is, at the speed it had.

## Less motion

When someone asks their system for less motion, things stop travelling and growing. Fades and colours stay, because they still explain what changed. You do not have to do anything.

To try it without changing your system, use the rendering tab in your browser’s developer tools.

## Change the springs

They are ordinary variables, so you can replace them:

```ts
import { spring } from '@snitt-ui/react/lib/motion';

const { duration, easing } = spring({ bounce: 0.1, duration: 260 });
document.documentElement.style.setProperty('--spring-move', `${duration}ms ${easing}`);
```

`bounce` goes from 0, which arrives without going past its goal, to about 0.4, which is playful.

## Use the parts

The pieces our components are made of are there for yours too:

| Component | What it does |
| --- | --- |
| [Glider](/components/glider) | One background that slides between the items of a group |
| [Swap](/components/swap) | Trades one label or icon for another |
| [Text morph](/components/text-morph) | Changes a word by moving the letters both have |
| [Number ticker](/components/number-ticker) | Rolls digits up or down when a number changes |
| [Animated icon](/components/animated-icon) | Icons that turn into their opposite |
| [Status icon](/components/status-icon) | Waiting, then done or failed |
| [Auto height](/components/auto-height) | A box that follows the height of its content |

For lists, `useListMotion` moves rows when you add, remove or reorder them:

```tsx
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';

const list = useListMotion<HTMLUListElement>();
return <ul ref={list} className="relative">…</ul>;
```
