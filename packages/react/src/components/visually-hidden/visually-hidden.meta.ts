import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Visually hidden',
  category: 'utilities',
  summary: 'Text for screen readers only, and a skip link that shows on focus.',
  aliases: ['VisuallyHidden', 'SrOnly', 'ScreenReaderOnly', 'SkipLink', 'SkipNav'],
  anatomy: `<SkipLink href="#main" />
<VisuallyHidden>3 new orders</VisuallyHidden>`,
  parts: ['VisuallyHidden', 'SkipLink'],
  motion:
    'A skip link slides in when it gets focus.',
  examples: [
    { id: 'basic', title: 'Say what the eye already sees' },
    { id: 'skip-link', title: 'Skip link', description: 'Press Tab inside this example. The link drops in from the top of the window.' },
    { id: 'heading', title: 'A hidden heading', description: 'With `render` the hidden text can be any element.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Reaches the skip link, which then shows.' },
    { keys: ['Enter'], does: 'Moves focus to the content the skip link points at.' },
  ],
  accessibility: {
    handled: ['The skip link moves focus, not only the scroll position.'],
    yours: ['Put the skip link first on the page and give its target the id it points at.'],
  },
  usage: {
    use: ['Giving context that sighted people get from the layout.'],
    avoid: ['Hiding something from everybody. Do not render it, or use `hidden`.'],
  },
  related: ['link', 'navbar'],
});
