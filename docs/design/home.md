# The home page

The code is in `apps/docs/app/home/`. `pnpm check:home` uses it the way a visitor does.

**For:** somebody who builds interfaces with React and is comparing libraries.
**Job:** in five seconds they know what it is, and in a minute they have used it. The one action is Browse components.
**Reference:** [elyx.design](https://elyx.design). The page follows its layout and mood closely: near black and white in turn, broad light headlines, one product window that lies back and stands up, pictures of the sky, hairlines. The words, the pictures, the letters and the demos are ours. Nothing was copied from their files.

## How it is made

- **Letters.** Snitt Wide is drawn from our own Snitt Grotesk by `tools/build-wide.py`.
- **Pictures.** The fells, the clouds, the pink light and the sky are worked out from noise by `tools/build-skies.py`.
- **Light.** The dotted horizon is one canvas (`horizon.tsx`). The planet behind the theme engine takes the colour the visitor picks.

## Sections

| Section | What it proves |
| --- | --- |
| Hero | A working shop in a window. A hand shows what it does, once, and leaves at the first touch |
| Forty seconds, cut from one block | The launch film. Its white scenes happen on the page itself, and the bar below it is one block, cut where the film changes |
| It moves because you did | Three habits of movement, large, at the speed you choose |
| Every part you’d expect | A data grid, an agent, dates, a form and a chart, running. Then the names of all components |
| Bring the colour that breaks everything else | The engine, with contrast worked out while you watch |
| Take the code, keep the updates | Upgrade, agents, languages, names |
| Take it from your terminal | The real commands and what they answer |
| Start from a screen that already works | Three of the real blocks in a browser |
| Pieces | Six of the second collection |
| What we checked, and what we haven’t | The gaps, said plainly |
| Free, and that is all of it | There is no paid tier |

## Rules

- **Nothing is claimed that cannot be counted or tried.** Numbers come from the catalogue when the site is built. No users, stars, logos or quotes: there are none yet. When a check changes in `docs/guides/accessibility.md`, change `checked.tsx` as well.
- **1,260 colours** is what `create-theme.test.ts` runs: 60 hues, 7 lightnesses, 3 strengths.
- **Demos are the library**, imported the way a visitor would. The only drawings are the jacket, the bars in the hero and the line drawings.
- **Gradients, glow and the see-through bar belong to this page.** The components themselves have none.
- **Nothing fades up on scroll.** What moves is the window that stands up, the hand, the stage and whatever somebody touches.
- **The film is quiet until somebody asks.** It plays without sound while it is seen, rests when it is not, and stays a still for people who want less motion. The first time the sound is turned on it starts again. `--paper` in `home.css` is the colour of the film: change one and you have to change the other. The files are in `home/film/`: AV1, H.264, and a small one for phones.
- **What is heavy waits.** The five demos, the pieces and the window are fetched on the way there. The server has drawn the demos, so nothing jumps.
- **A new component on the page** has to be added to `home/tailwind.css`. The check says so when it is missing.
- After a change to the hero run `node tools/build-share.mjs`. It takes the picture for sharing and the one in the README.
