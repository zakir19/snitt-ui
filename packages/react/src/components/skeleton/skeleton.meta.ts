import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Skeleton',
  category: 'feedback',
  summary: 'Placeholders in the shape of what is coming, which give way to it without a jump.',
  aliases: ['Placeholder', 'Shimmer', 'ContentLoader'],
  anatomy: `<SkeletonReveal loading={loading} fallback={<SkeletonText lines={3} />}>
  {content}
</SkeletonReveal>`,
  parts: ['Skeleton', 'SkeletonText', 'SkeletonReveal'],
  motion:
    'The placeholder breathes quietly. When the content is there, one clean pass uncovers it in place.',
  examples: [
    { id: 'basic', title: 'A customer card', description: 'Lay the placeholders out like the content and nothing moves when it arrives.' },
    { id: 'shapes', title: 'Shapes', description: 'Give each piece its size with `className`.' },
    { id: 'text', title: 'Text', description: 'One line of placeholder takes exactly one line of text.' },
  ],
  accessibility: {
    handled: [
      'Placeholders are hidden from screen readers. The region says once that it is loading and once that it is done.',
      'With reduced motion the pieces stand still.',
    ],
    yours: ['Set `labels` to say what is loading.'],
  },
  usage: {
    use: ['A first load where you know the shape of what comes.'],
    avoid: ['A refresh of content already there. Use a loading overlay.', 'Waits under a moment.'],
  },
  related: ['spinner', 'loading-overlay', 'empty'],
});
