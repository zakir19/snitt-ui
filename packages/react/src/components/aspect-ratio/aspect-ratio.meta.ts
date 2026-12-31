import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Aspect ratio',
  category: 'layout',
  summary: 'A box that keeps its shape at any width.',
  aliases: ['Ratio', 'ResponsiveEmbed'],
  anatomy: `<AspectRatio ratio={16 / 9}>
  <img src={photo} alt="A tent by a lake" />
</AspectRatio>`,
  parts: ['AspectRatio'],
  motion:
    'When the ratio changes, the box reshapes and what comes after it moves along. It never moves while what is inside loads.',
  examples: [
    { id: 'basic', title: 'A wide frame' },
    { id: 'reshape', title: 'A crop preview', description: 'The frame reshapes when the ratio changes.' },
    { id: 'embed', title: 'An embed' },
  ],
  accessibility: { handled: ['It adds no role and no text.'], yours: ['Give what is inside its own name.'] },
  usage: {
    use: ['Video, maps and embeds that have no size of their own.'],
    avoid: ['A picture. `Image` reserves its own space.'],
  },
  related: ['image', 'card'],
});
