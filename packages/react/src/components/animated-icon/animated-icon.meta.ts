import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Animated icon',
  category: 'motion',
  summary: 'Icons with two states that turn from one into the other.',
  aliases: ['MorphIcon', 'IconTransition', 'LottieIcon', 'HamburgerIcon'],
  anatomy: `<AnimatedIcon name="menu" active={open} />`,
  parts: ['AnimatedIcon'],
  motion:
    'Each icon turns into its opposite: three lines cross into a close sign, an eye closes, a sun becomes a moon. Press again halfway and it turns back from where it is.',
  examples: [
    { id: 'basic', title: 'All icons', description: 'Press one to see it change. The parts of an icon move by themselves; nothing is swapped.' },
    { id: 'in-button', title: 'In a button' },
  ],
  accessibility: {
    handled: ['The icon is hidden from screen readers.', 'With reduced motion nothing moves: parts take their new place at once, and what comes or goes fades.'],
    yours: ['Say what the button does in its own label. The icon does not say it.'],
  },
  related: ['status-icon', 'swap', 'button'],
});
