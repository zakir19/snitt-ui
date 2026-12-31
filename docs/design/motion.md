# Motion

Movement is what people should remember about Snitt. This is how it works and why. For using it in an app, see the [motion guide](../guides/motion.md).

## Clean break

A part answers the moment you touch it, comes loose, travels and settles. Surfaces open out of the control you used and fold back into it. Neighbours make room. Nothing moves that nobody moved.

That is the same idea as [the cut](README.md), seen over time. A gap can open. A part can come loose. A piece can go from one place to another and fuse again.

## Rules

1. **Answer within 100 ms**, on press rather than on release. Never hold back an action until an animation ends.
2. **Leave faster than you arrive**, in about 60% of the time. People have already decided to go.
3. **Everything can be interrupted.** Halfway through, a movement turns around from where it is and at the speed it had.
4. **Shape says state.** Fully round means chosen, held or open. It never means hover or focus.
5. **How often decides how much.** What someone does a hundred times a day stays quick or still. A rare moment may be special.
6. **The keyboard is instant.** Highlights jump, and a menu opened with a key is there at once. Results may still move: a tick, a toast, a number.
7. **Nothing loops** unless it means “in progress”.
8. **Never motion alone.** Shape, text or an icon says the same thing.
9. **Less motion means less movement**, not no feedback. Fades and colours stay.
10. **Stay off the main thread** where possible: `translate`, `scale`, `rotate`, `opacity` and `clip-path`. The exceptions are corners, the height of a panel that opens, the edges of a `Glider`, SVG strokes, and a blur of up to 3 pixels on a word or an icon.

## Springs

| Spring | Bounce | Time | For |
| --- | --- | --- | --- |
| `press` | 0 | 180 ms | A control answering a finger, a gap opening |
| `move` | 0.15 | 340 ms | Something sliding to a new place |
| `pop` | 0.25 | 300 ms | Something small arriving |
| `settle` | 0.08 | 420 ms | Something large arriving, or a height |
| `loose` | 0.3 | 360 ms | A part coming loose, a rare moment of success |

The time is how long the main part of the movement feels. The curve in CSS is a little longer, because a spring takes a while to come to rest completely.

`tools/build-styles.mjs` works out each curve and writes it to `springs.css` as a variable that holds both the time and a `linear()` easing. Change the numbers in `lib/motion.ts`, never the CSS.

## Tools

| Tool | Reach for it when |
| --- | --- |
| A transition with a spring variable | Something changes state |
| `Glider` | One background moves between the items of a group. With `invert` the text changes colour exactly at its edge |
| `useListMotion` | Items are added, removed or reordered |
| `AutoHeight` | A box changes height because its content did |
| `Swap`, `TextMorph` | A label or an icon is replaced |
| `travel()` | You measured a distance and want to come from there. It takes over the speed of a movement that is still running, or of a finger |
| `lib/gesture.ts` | Something is dragged: speed, where a throw will land, resistance at the end |

## How we check it

`pnpm film <component> <example> --do click:…` freezes every animation on the page and takes a picture at set times. A film shows what an eye misses: a flash of the wrong colour, text that lags behind its background, two things that should start together and do not.

Look at the way in, the way out, and a change of mind halfway.

## What we left out, and why

- **Fading things in on scroll.** It makes people wait for text they came to read.
- **Cards that lift on hover.** Nothing happens when you hover, so nothing should seem to.
- **Shimmer borders, parallax, typing effects.** They draw the eye to where nothing happens.
- **An animation library.** See [decision 4](../adr/0004-motion-without-a-library.md).
