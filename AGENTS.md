# Working on Snitt

Snitt is a React component library that people either install from npm or copy into their own project. This file is the contract for changing it, for people and for coding agents. Read it before you write a component, then read the reference components named below.

## Map

| Where | What |
| --- | --- |
| `packages/react/src/components/<name>/` | One component: source, docs data, examples, tests |
| `packages/react/src/hooks/`, `src/lib/` | Shared hooks and helpers |
| `packages/react/src/styles/core.css` | Token mapping and the shared `sn-` utilities |
| `packages/pieces/` | The second collection: animated styles, one file each. It has its own `AGENTS.md` |
| `packages/tailwind/` | The same styles in one generated file, for people who copy components |
| `packages/react/src/theme/` | The theme engine: one brand colour in, a checked theme out |
| `packages/react/workbench/` | Long-lived server for tests, types and screenshots |
| `apps/docs/` | The docs site. It is generated from the component folders |
| `apps/docs/app/home/` | The home page. Why it looks and reads like this is in `docs/design/home.md`: read that before you change a word. `pnpm check:home` uses it the way a visitor does |
| `tools/` | Lint rules, registry build, checks |

## Commands

Start `pnpm workbench` once and leave it running. Then:

```sh
pnpm check button                 # house rules, types and tests for one component
pnpm shot button                  # a picture of its examples, light and dark
pnpm shot dropdown-menu basic --do "click:Order actions" --do press:ArrowDown
pnpm shot button --mobile --rtl   # also --forced, --density compact, --light
pnpm film toggle-group basic --do click:Month   # the movement, frame by frame
```

Look at the pictures and the films. Passing tests do not mean it looks right.

## A component folder

```
button/
  button.tsx           the component, all parts in one file
  button.css           only for its own @keyframes or @utility, names start with snitt-
  button.meta.ts       what the docs, the registry and llms.txt say about it
  button.test.tsx      behaviour, plus describeExamples()
  examples/
    variants.tsx       one runnable example per file, default export
```

Reference components. Copy their shape:

- `button`: variants, sizes, loading, link version
- `choice-card`, `table`: a front that fills when it is chosen, rows cut from one block
- `field` and `input`: forms, Base UI `Field` wiring, translated text
- `segmented-control`: the cut, a gliding piece that also works before hydration, shared context
- `dialog`: portal, focus, growing out of its button, phone layout
- `dropdown-menu`: popups that unfold, rows, submenus
- `number-ticker`, `status-icon`: the motion kit at work

## Design

**Cut, not ruled.** Parts that belong together are one block with a thin gap sliced through it. Tight corners at the gap, full corners outside. No divider lines between parts of one control.

- `sn-cut-x`, `sn-cut-y` on the group. `sn-loose` behind a state variant on the chosen part (`data-pressed:sn-loose`): it rounds off, so state never depends on colour alone.
- `sn-slice` for a cut across one surface, such as between menu groups or above a dialog footer.
- Rows are parts too. A table or a list is a block cut between its rows, never rows with lines under them.

**A block stands out from what it lies on.** Fill the parts you cut with `bg-block`. It is white on the page, grey on a white card, and white again inside a grey block, because `bg-card`, `bg-popover` and `bg-background` tell what is inside them. Never pick the grey yourself. `bg-secondary` is for what has to stay grey everywhere: the track of a progress bar, a skeleton.

**An edge means you can use it.** Fields and outline buttons have a strong edge (`border-input`, at least 3:1). Surfaces have none: a card is `bg-card` on `bg-background`. Never a border and a shadow on the same thing.

**Ink shows where you are, colour shows what to do.** The current tab, page or view is `bg-foreground text-background`. `bg-primary` is for the main action and for values chosen in a form: a ticked box, a switch, a picked date.

**Chosen is solid.** What is picked fills up with `bg-primary` and comes loose: a day in a range, a tag, a row in a list. On something large, such as a card or a table row, only its front fills, the part with the tick. Never a pale tint of the brand colour.

**Tone is a part, not a wash.** A status or a message keeps ordinary ink on ordinary grey. Its tone is a solid part cut from it (`alert`) or a mark with a shape of its own (`badge`). No pastel boxes: the `-soft` fills are only for behind running text, such as a mention, and for the lines of a code diff.

**One component for one job.** Look for what is there before you add one. Two that look the same are one too many: a single choice is `segmented-control`, several at once is `toggle-group`.

**Quiet.** One `bg-primary` button per view. No gradients, glows, glass, tinted icon tiles, decorative icons, uppercase labels, or coloured bars down the side of a card.

### Motion

Motion is what people remember about Snitt, so every component has one motion idea of its own. The character is a **clean break**: a part answers the moment you touch it, comes loose, travels and settles. Surfaces open out of the control you used and fold back into it. Neighbours make room. Nothing moves that nobody moved.

1. Answer within 100 ms, on press rather than on release. Never delay an action until an animation ends, and never block the pointer while something moves.
2. Leaving is faster than arriving, about 60% of the time.
3. Everything can be interrupted. Use transitions for states and the kit for travel, not keyframes.
4. Move with `translate`, `scale`, `rotate`, `opacity` and `clip-path`. The exceptions are corners, the height of a panel that opens (Base UI gives you the variable), the edges of a `Glider`, SVG strokes, and up to 3px of blur on a word or an icon.
5. What people do a hundred times a day stays quick: highlights glide in about 150 ms under the pointer and jump under the keyboard, typing never animates, and a menu opened from the keyboard is there at once (`data-instant`, which Base UI sets).
6. Stagger only on a first appearance: at most 6 items, 25 ms apart, and all of them can be clicked from the first frame.
7. Nothing loops unless it means “in progress”. No fade-up on scroll, no hover lift, no shimmer borders, no parallax.
8. With reduced motion, fades and colours stay and movement goes. The kit and the utilities already do this. For your own transitions add `motion-reduce:` or `@media (prefers-reduced-motion: reduce)`.
9. Watch it with `pnpm film`. A movement you have not seen frame by frame is not done.

One spring for each kind of movement. In CSS a spring is time and curve in one variable: `transition: translate var(--spring-move)`, or in a class `[transition:translate_var(--spring-move),opacity_120ms]`. In JavaScript pass the name: `{ spring: 'move' }`.

| Spring | For |
| --- | --- |
| `press` | A control answering a finger, a gap opening |
| `move` | Something sliding to a new place: a thumb, a row, a value |
| `pop` | Something small arriving: a menu, a tick, a badge |
| `settle` | Something large arriving, or a height: a dialog, a panel |
| `loose` | A part coming loose, a rare moment of success |

`--ease-snap` is for fades and exits, `--ease-drawer` for sheets.

The kit. Use it instead of writing the same thing again:

| Piece | For |
| --- | --- |
| `Glider` (`components/glider`) | One active background that slides between items. `invert` for ink on a light block: the text turns to the opposite colour exactly at its edge (`tabs`). `pace="quick"` for a highlight under the pointer (`dropdown-menu`) |
| `Swap` | Exchanging a label or an icon. `effect="pop"` for icons |
| `TextMorph` | Two short labels that share letters, such as “Save” and “Saved” |
| `NumberTicker` | Numbers that change. Digits roll up or down |
| `AnimatedIcon`, `StatusIcon` | Icons with two states, and waiting to done or failed |
| `AutoHeight` | A box that follows the height of its content |
| `useListMotion` | Items added, removed or reordered. Put the ref on the list, which needs `relative` |
| `motion()`, `travel()`, `glideFrom()` in `lib/motion.ts` | One-off springs on an element, with speed handed over when interrupted |
| `lib/gesture.ts` | Drags: speed, projection, snapping, rubber bands |
| `sn-unfold`, `sn-pop`, `sn-settle`, `sn-fade` | Menus and popovers, tooltips and badges, dialogs, backdrops |

### Shared utilities

| Class | For |
| --- | --- |
| `sn-focus`, `sn-focus-inset` | The focus ring. On everything that takes focus. Inset when neighbours touch |
| `sn-press` | Press feedback and state transitions on a control |
| `sn-target` | 44px touch target for anything smaller. Needs `relative` |
| `sn-unfold`, `sn-pop`, `sn-settle`, `sn-fade` | Enter and exit: menus and popovers, tooltips, dialogs, backdrops |
| `sn-well` | Anything you type or pick in. Includes focus, invalid, disabled and read-only |
| `sn-popup` | The surface of a menu, select or popover |
| `sn-option` | One row inside it. Reads `data-highlighted` and `data-disabled`. Add a quick `Glider` to the popup for the highlight |
| `sn-cut-x`, `sn-cut-y`, `sn-loose`, `sn-slice` | The cut. Pressing a part opens the gaps around it. `sn-whole` on a child leaves its corners alone |
| `sn-split-x`, `sn-split-y` | With a cut group: neighbours of an open or chosen part take outer corners where they face it |
| `sn-draw` | A tick or stroke that draws itself |

A single Tailwind class on the same element wins over these, so people can always override them.

### Tokens

Only token colours: `background`, `card`, `popover`, `block` (what parts are cut from, with `block-hover`), `muted`, `secondary` (tracks), `accent` (highlight), `border` (quiet lines), `input` (strong edges), `ring`, and for each of `primary`, `success`, `warning`, `info`, `destructive`:

| Token | For |
| --- | --- |
| `bg-success` + `text-success-foreground` | Solid fill and the text on it |
| `bg-success-ink` + `text-background` | A deep fill that is not a status, such as an avatar |
| `bg-success-soft` + `text-success-ink` | Only behind running text and in a code diff |
| `text-success-ink` | Coloured text or icon on the page |
| `border-success-edge` | A line or mark that has to be seen, 3:1 |

Text is `text-foreground` or `text-muted-foreground`. Never use opacity to make text lighter: it breaks contrast. The theme engine tests every pair above, so correct tokens mean correct contrast.

Sizes: controls are `h-8` (sm), `h-9` (default), `h-11` (lg). Text in controls is `text-sm`. Corners: `rounded-md` for small, `rounded-lg` for controls, `rounded-xl` for popups and cards, `rounded-2xl` for dialogs. Inner corners are the outer radius minus the padding. Icons come from `lucide-react`, `size-4`.

Never use `dark:`. Tokens change with the mode.

## Code

- React 19: plain functions, `ref` is a prop, no `forwardRef`. `'use client'` on line 1 when the file uses state, effects, context or handlers. Leave it off when it does not, so the component renders on the server.
- Export flat named parts: `DialogTitle`, not `Dialog.Title`. When shadcn/ui has the same component, use its part names. People and coding agents already know them.
- Every part gets `data-slot="dialog-title"`, spreads `...props` last, and merges `className` with `cn()`.
- Props are an exported interface with a comment on every prop of our own, and `@default` where there is one. Those comments are the docs. For Base UI parts: `extends Omit<XPrimitive.Part.Props, 'className'>` plus `className?: string`.
- State names follow Base UI: `value`, `defaultValue`, `onValueChange`, `open`, `onOpenChange`, `checked`, `onCheckedChange`.
- Build on Base UI (`@base-ui/react/<part>`) when it has the behaviour. Do not write your own focus trap, popup positioning, roving focus or dismissal. For your own state, `useControllableState`.
- Compose with children and parts. No boolean props that switch layouts, no `renderHeader` props.
- Derive during render. An effect that only sets state is a bug.
- Nothing in render may differ between server and browser: no `Date.now()`, `Math.random()`, `window`, or the browser's own locale. Use `useHydrated`, `useId`, `useLocale`.
- Imports are relative with the extension: `'../../lib/utils.ts'`, `'../button/button.tsx'`.
- Several refs on one element: `mergeRefs(own, ref)` from `lib/refs.ts`. In a `useMemo` when one of them starts something, like `useListMotion`.
- Do not add dependencies. What is already there: Base UI, `lucide-react`, `class-variance-authority`, `cn`. Heavier engines (TanStack Table and Virtual, Recharts, React Aria for dates and colour, `react-resizable-panels`, `marked`, `uqr`) are optional peers and stay inside the few components that need them.
- Comments say why, not what.

## Languages and directions

- Logical utilities only: `ms-`, `pe-`, `inset-s-`, `text-start`, `rounded-s-`, `border-e`. Flip directional icons with `rtl:-scale-x-100`.
- Every built-in text is translatable: `const defaultLabels = { close: 'Close' }` and `useLabels('dialog', defaultLabels, labels)`. Use the folder name as the key. Take a `labels` prop when there are more than two texts. Texts are data, never functions: `'Remove {name}'`, and plural forms for what counts, `defineLabels({ rows: { one: '{count} row', other: '{count} rows' } })`. Fill them with `fillLabel(locale, labels.rows, { count })` from `lib/labels.ts`.
- Format with `numberFormat`, `dateFormat` and friends from `lib/intl.ts` and `useLocale()`. Never join translated pieces with `+`.
- Dates are ISO strings: `'2026-06-10'`, `'14:30'`. The helpers are in `lib/dates.ts`. Never a `Date` in the public API for a calendar day: it shifts by a day across time zones.

## Accessibility

The floor is WCAG 2.2 AA. On top of that:

- Native elements first. No click handlers on a `div`.
- Every control has a name. Icon-only buttons take `aria-label`.
- Everything works from the keyboard, focus is always visible, and focus never falls back to the top of the page when something closes, is removed or is disabled.
- Anything you can drag also works with buttons or keys.
- Enter and Escape do nothing while someone composes text: check `isComposing(event)`.
- What changes without focus moving is said out loud with `announce()`. Call `prepareAnnouncer()` in an effect first. Say results (“3 orders found”), not every step.
- State is never colour alone, and still shows in forced colours. Filled blocks have `border border-transparent`, which becomes visible there.
- Hover-only content also appears on focus.

## Docs data and examples

`*.meta.ts` is typed by `src/meta.ts`. `motion` says in a sentence or two what moves and why, in the words of the person using it. The first example is the one people see first: make it the most ordinary real use.

Examples are what people copy, so they are written the way we would write an app:

- Import from `@snitt-ui/react/<name>`, never a relative path.
- Real content from one small world: Nordlund & Co, a Swedish shop for outdoor clothes, with orders, customers, products, invoices and staff (Maja Lindqvist, Aksel Berg, Noor Haddad, Jonas Ek). Email addresses end in `.example`.
- Every example works by itself: a label for every field, a name for every group, nothing that throws or does nothing.
- They have to fit a 320 pixel screen.

Writing, everywhere a person reads it: plain verbs, sentence case, short sentences. Say what a button does (“Save customer”, not “Submit”). Errors say how to fix the problem. No dashes between clauses, no “…” made of three dots, no exclamation marks, no “simply”, “powerful” or “seamless”.

## Tests

Start each file with `describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }))`. That checks every example for accessibility problems in both modes, console errors, a 320 pixel screen in both directions, and hydration. Then test behaviour, the way a person meets it:

- Every key in the `keyboard` table of the meta file.
- Focus: where it goes on open, close and removal.
- Controlled and uncontrolled use.
- The accessible name and state of each part.
- For popups: `findViolations()` while it is open, in both modes.
- The bugs this kind of component usually has.

Vitest 5 in a real browser:

- `await render(...)`, then `page.getByRole(...)`, `await expect.element(locator)...`, `userEvent.keyboard('{ArrowDown}')`.
- `toHaveTextContent('x')` matches the whole text. For part of it use `toMatchTextContent('x')`.
- Locators are strict: more than one match is an error. Use `{ name, exact: true }`.
- Wait for state with `expect.element` or `expect.poll`, never with a fixed delay. `settled()` from `test/a11y.ts` waits for animations.
- Copies left behind by leaving items carry `data-ghost`. Skip them when you count.
- `commands.emulateMedia({ reducedMotion: 'reduce' })` for system settings. Reset it afterwards.

## Done means

1. `pnpm check <name>` passes.
2. You looked at it in light, dark, on a phone and right to left, with popups open and in every state, and it looks like it belongs with the reference components.
3. You filmed its motion, in and out, and it is worth watching.
4. Long names, empty values and many items do not break it.
5. Anything you left out or could not test is written down.
