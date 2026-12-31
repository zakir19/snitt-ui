# Working on pieces

Pieces are Snitt's second collection: more than a thousand animated styles, each a single file with nothing to install beside React. `@snitt-ui/react` is the quiet, accessible set you build a product with. Pieces are where people come for something they have not seen before. The rules in the main `AGENTS.md` about writing, languages and accessibility hold here too. Its rules about looks do not: a piece may loop, glow or fill the screen when that is its idea.

## What makes it a piece

**One idea, carried through.** Say it in one sentence: what you see happen, and what makes it happen. If the sentence needs an “and also”, it is two pieces.

**Nobody could have predicted it from another piece.** A different thing moves, for a different reason, in a different way. Another colour, speed, direction, size or number is a prop of the piece that exists. `node tools/pieces.mjs same <name>` compares the code with all others, and the gallery puts them side by side.

**It comes from somewhere.** The best ideas borrow from the physical world: cloth, paper, locks, instruments, weather, print, maps, food, sport, light. They keep the behaviour, not only the picture. A latch lifts before it falls.

**It is finished.** It looks right before, during and after, in light and dark, on a phone, with one word and with ten.

Worn out, so not here: purple to blue gradients, rainbow text, glow for its own sake, frosted glass on everything, a coloured bar down one side of a card, uppercase labels with wide spacing, fade-up on scroll, cards that lift on hover, near-black with one acid colour, spinning gradient borders, a spotlight that follows the pointer over a card, blobs. If a piece needs one of these, it has to do something with it that nobody has seen.

**Kind.** Nothing that turns a people, a faith or somebody's grief into a costume, and nothing that makes fun of the person who uses it.

**Original.** Do not open, copy or port code from other collections. React Bits and Animate UI carry the Commons Clause, Aceternity has its own licence. An idea is free, their code is not. Build from the idea in the catalogue and from how the real thing behaves.

## Files

```
src/<category>/<name>.tsx        the piece: one export, named after the file
src/<category>/<name>.demo.tsx   `meta` as plain data, and a default export that shows it
src/kit/                         what pieces share. Ask before you change it
```

Look at these before you write one. They show every tool in the kit at work:

| Piece | Shows |
| --- | --- |
| `text/paper-unfold` | Text cut into words, CSS only, runs before any script |
| `buttons/zip-button` | Hover and keyboard focus, right to left |
| `controls/latch-switch` | A real checkbox in disguise, a movement there and back in one transition |
| `backgrounds/contour-map` | A shader with uniforms and the pointer |
| `backgrounds/reed-field` | A canvas with things that remember their speed |
| `charts/cut-area` | The chart frame, scales, tooltip and table |
| `scroll/running-stitch` | Scroll-driven CSS with a finished state for older browsers |
| `loaders/loom-shuttle` | A loop with a still picture for less motion |
| `feedback/rubber-stamp` | One-off animations from a click |

## The kit

| | |
| --- | --- |
| `<Style name="ink-drop">{css}</Style>` | The CSS of a piece, in the head once. Classes, keyframes and `@property` names start with `sp-<name>`. The root also has the class `sp` |
| `var(--sp-ink)` and `paper card soft line edge quiet tone on-tone tone-soft tone-ink good good-ink bad bad-ink ring 1…8` | Colours. They follow the theme and the mode. `ink` on `paper` or `card`, `on-tone` on `tone`, `quiet` for lesser text. `1` to `8` are the chart colours, in that order |
| `var(--sp-press)` `move pop settle loose` | Springs for `transition` and `animation`, time and curve in one: `transition: translate var(--sp-move)` |
| `var(--sp-out)` `var(--sp-both)` | Curves for fades and for things that go and stop |
| `Split` | Text into words or letters with `--i`, and the whole sentence once for screen readers |
| `Canvas` | 2D canvas: size, sharpness, theme colours (`colors`, with `colors.dark`), pointer, off screen, less motion. Materials of its own go in `palette={{ brass: 'light-dark(#b8872e, #d9a94a)' }}` and arrive ready to paint with. `wakeRef` wakes it from a button |
| `Shader` | Fragment shader. All shaders share one WebGL context, so a page can hold any number. `density` is there for lines of a fixed width, `wakeRef` for uniforms that change outside of React |
| `useFrame` | A loop that stops when nobody sees it. Return `false` to rest, call what it returns to wake |
| `useHold` | Held down by pointer, finger, Enter or Space |
| `usePointer`, `createSpring`, `animate` | Pointer without rendering, a number on a spring, `element.animate()` with a spring |
| `spotOn(element, event)` | Where on an element somebody pressed, in its own pixels. The gallery and the home page show pieces smaller and larger than they are, so never write `clientX - box.left` |
| `scaleOf(element)` | How much larger than itself the piece is shown. Divide the way a finger went by it, or the piece runs ahead of the finger |
| `useSeen`, `useSize`, `useReducedMotion`, `useScrollProgress` | Once on screen, size, preference, how far through a tall element |
| `createRandom(seed)`, `hash`, `noise` | Chance that is the same on the server |
| `Chart`, `AxisX`, `AxisY`, `Key`, `useTween`, `scale.ts`, `shape.ts` | Charts. `before`, `overlay` and `after` hold what goes above, on and under the drawing. The class `sp-chart-range` turns a native range into a line people drag across it |
| `parseDay`, `addDays`, `daysBetween`, `formatDay` | Calendar days as text, `'2026-06-10'`, the same on the server and everywhere |
| `Scroller` | Only in demos: a small page to scroll in |
| `vars({ '--i': 2 })`, `classes(…)` | Custom properties in `style`, class names |

## Rules

A script checks most of them: `node tools/pieces.mjs check <category>/<name>`.

1. Only `react` and `../kit/…`. No Tailwind classes, no other package, nothing from the network. Pictures are drawn in SVG, CSS or canvas.
2. Prefer CSS, then the Web Animations API, then a canvas, then a shader. Leave `'use client'` off when nothing needs the browser.
3. Move `translate`, `scale`, `rotate`, `opacity`, `clip-path`. Things people touch answer within 100 ms and can be interrupted, so they use transitions, not keyframes. Leaving is faster than arriving.
4. Real elements: `button`, `a`, `input`, `details`. What a pointer can do, a keyboard and a finger can do. What shows on hover also shows on focus. Keep the focus ring.
5. The pointer stays visible. Effects follow it, they never replace it.
6. `prefers-reduced-motion`: show the finished state, or fade. For a canvas or a shader choose a good moment with `still`.
7. The server sends finished content. Nothing starts invisible and waits for a script. An entrance uses CSS keyframes from the first paint.
8. Text stays readable all the time: 4.5:1, also over a moving background. State is never colour alone. Something survives in forced colours, where backgrounds and shadows disappear.
9. It fits 320 pixels and works right to left. Use `inset-inline-start`, `margin-inline` and friends.
10. No more than three flashes a second. Nothing that hijacks scrolling. No sound without a click.
11. Under 5 kB compressed, and under 4 ms of script per frame.
12. What script works out for the markup, such as a sine in an SVG path, is rounded: `toFixed(2)`. The last digits differ between server and browser, and React complains.
13. `{...props}` and `className` go on the root. Every prop of our own has a comment. Text people read is a prop or `children`. No more than about six props: the ones somebody will really turn.
14. When a change also takes away the element that has focus, write the delay and the duration on the element that moves. A selector on a class higher up comes too late: the browser works out the styles in between.

## Charts

A chart is read by someone who has to decide something, so it is a piece with extra duties.

- The form fits the job: change over time, comparison, parts, spread, relation, flow, place. If one number says it, it is not a chart.
- Marks tell the truth. Bars start at zero. Areas grow with the value, not with its radius. One y scale, never two. A missing value is a gap, not a guess. Made-up data in a demo is plausible and has a name and a unit.
- Colours of series are `--sp-1` to `--sp-8` in that order, and belong to the thing, not to its rank. More than about five series: group, or show small multiples. One series uses `--sp-1` and needs no key. Amounts use one hue from light to dark, a middle point uses two hues with grey between. Good and bad use `good` and `bad` with a word or a sign beside them.
- Marks stand out at 3:1 without pointing at them. Text is `ink` or `quiet`, never the colour of a series. Grid and axes stay quiet. Name lines at their end when there is room.
- Every chart uses `Chart` from the kit, or does the same work: a label that says what it shows, points you can walk with the arrow keys, a real table for screen readers.
- Movement keeps track of things. A mark travels from its old value to its new one (`useTween`), it does not fade out and in. Values never overshoot. First the scale, then the marks. Live data has a pause.

## The demo

Real content from Nordlund & Co, a Swedish shop for outdoor clothes (Maja Lindqvist, Aksel Berg, Noor Haddad, Jonas Ek). No names of real companies or products. Show the most ordinary use: a headline is a headline, a button says what it does. `controls` lists the props worth playing with, and the demo takes them as props. `play` says what sets it in motion, so the film tool knows what to do. `mood` is `quiet` for something you could use all day in a product, `loud` for a page that has to be remembered.

## Looking at it

`node tools/pieces.mjs film <names>` takes five moments in light and one in dark, up to six pieces a sheet. Look at every sheet and be hard on it:

- Would someone send this to a friend? If not, what is missing: the idea, the weight, the timing or the finish?
- Can you see in the frames what the summary says?
- Does it start at once and land well? Is anything cut off, crooked, too small, touching?
- Is it a picture of the thing, or does it behave like the thing?

`--at 200,900,2500` films moments of your own. `times: 3` in the meta shows an idea that needs three clicks. When the first control is not the one that matters, or an idea needs a long drag, a hold or an undo, tell the film what to do: `--do "click:Send" --do wait:1500 --do "click:Undo"`, `--do drag:200,0`. If that is how the piece always has to be seen, put the steps in the meta as `film: ['drag:200,0']`, or write how far to pull on the handle itself: `data-grab="0,120"`. All steps are listed at the top of `tools/pieces.mjs`.

Files for yourself, such as a script or a list, start with the name of your batch: several makers share one scratch folder.

Then fix it and look again. A piece that is only fine gets another idea or gets dropped.
