# The launch film

`STORY.md` says what is in it and why. This says how to make it again.

The film is a web page that draws itself at any moment you ask for. The first half is drawn on a canvas. In the second half the shop, the chat and everything on the wall are the components of this repository, running on the film's own clock.

```sh
node render.mjs build            # the page. It borrows the packages of apps/docs
node marks/draw.mjs all          # the mark in its materials
node wall/shoot.mjs              # a picture of every component. The four tall ones need their names after it:
node wall/shoot.mjs navbar scroll-progress table-of-contents transfer-list
node render.mjs chat             # the chat as it looks when it becomes a piece of the wall
node render.mjs build            # again, now with those pictures

node render.mjs cues && python sound/score.py
node render.mjs film             # or in parts at the same time: film 0 12.6, film 12.6 23.33333
node render.mjs join             # build/snitt-launch.mp4
```

To look at something first: `node render.mjs stills 1,2.5,4 name` or `node render.mjs strip 10.2 11 12 name`. Both write a sheet to `build/name.jpg`.

| To change | Look in |
| --- | --- |
| When something happens | The beats at the top of each scene. One beat is 28 frames, `at(5)` is the fifth |
| Words | `caption(…)` and `line(…)` in the scene |
| What the hand does | The list of stops in `src/shop.tsx` and `src/chat.tsx` |
| Music | `sound/score.py`, the calls to `groove`. Sound effects are `cue(…)` next to what makes them |
| A material | `src/marks.ts`, and their order in `marks/draw.mjs` |

Needs Node, ffmpeg, Python with numpy and scipy, and the packages of the repository. `build/` is not in git.
