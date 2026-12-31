---
title: Accessibility
summary: What is tested, what is not, and what is left to you.
order: 5
---

The goal is WCAG 2.2 at level AA. A component library cannot make a product accessible by itself, so this page says what we check and what we do not.

## Checked for every example

These run in a real browser, and a component cannot be released when one fails:

- axe finds no problems, in light and in dark.
- Nothing overflows on a screen 320 pixels wide, left to right and right to left.
- What the server sends is what the browser would have rendered.
- Every key in the keyboard table does what the table says.
- Focus moves somewhere sensible when something opens, closes or is removed. It never drops to the top of the page.
- The colours in the theme clear their contrast on every surface they are used on.

## Not checked yet

- **Screen readers.** The markup and announcements are built for NVDA, JAWS and VoiceOver, and tested as an accessibility tree. We have not been through every component with each of them.
- **Voice control** and switch devices.
- **Real phones.** Touch is tested in an emulated browser.

If you find something wrong with one of these, please tell us. It counts as a bug, not a request.

## Built in

- State is never shown by colour alone. A chosen part also changes shape, a status has an icon or a word.
- Everything still shows in forced colours, the high contrast mode in Windows.
- Targets smaller than 44 pixels get a larger touch area on touch screens.
- Whatever can be dragged can also be done with buttons or keys.
- Results that appear without moving focus are announced.
- Enter and Escape wait while someone composes Japanese, Chinese or Korean text.
- Movement stops for people who ask for less motion.

## Left to you

- **Names.** An icon-only button needs an `aria-label`. A field needs a label. The types ask for it where they can.
- **Words.** An error should say how to fix the problem.
- **Order.** Headings and landmarks belong to your page.
- **Media.** Pictures need a text alternative, video needs captions.

Each component page has a list of its own.
