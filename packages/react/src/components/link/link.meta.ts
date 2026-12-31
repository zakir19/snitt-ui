import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Link',
  category: 'navigation',
  summary: 'A link in a sentence or on its own, marked when it leaves your site.',
  aliases: ['Anchor', 'TextLink', 'NavLink'],
  anatomy: `<Link href="/orders/1042">Order 1042</Link>`,
  parts: ['Link'],
  motion:
    'The line under it grows from the side your pointer came in, and leaves by the side it went out.',
  examples: [
    { id: 'inline', title: 'In a sentence' },
    { id: 'standalone', title: 'On its own', description: 'No line at rest. It runs in from the side your pointer came from.' },
    { id: 'external', title: 'Leaving your site', description: 'A full address gets an arrow, and screen readers are told.' },
    { id: 'router', title: 'With your router', description: 'Pass your router’s link to `render`.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves to the link.' },
    { keys: ['Enter'], does: 'Follows it.' },
  ],
  accessibility: {
    handled: [
      'Links in text are underlined, so they do not depend on colour.',
      'Links that leave the site or open a new tab say so to screen readers.',
    ],
    yours: ['Write link text that makes sense alone. Not “click here”.'],
  },
  usage: {
    use: ['Going to another page or another place on the page.'],
    avoid: ['Saving, deleting or opening a dialog. Use Button.', 'A call to action. Use LinkButton.'],
  },
  related: ['button', 'breadcrumb', 'visually-hidden'],
});
