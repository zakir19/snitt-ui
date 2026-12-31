import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Image',
  category: 'data',
  summary: 'A picture that holds its place, comes into focus and has a fallback.',
  aliases: ['Picture', 'Thumbnail', 'Media'],
  anatomy: `<Image src={photo} alt="Green shell jacket" width={640} height={480} />`,
  parts: ['Image'],
  motion:
    'The picture comes into focus over its blurred version, and nothing around it moves. One that was already loaded is simply there.',
  examples: [
    { id: 'basic', title: 'Picture', description: 'With `width` and `height` the space is there before the picture is.' },
    { id: 'loading', title: 'Placeholder', description: 'A tiny version waits, blurred, and the real one comes into focus.' },
    { id: 'broken', title: 'When it fails' },
  ],
  accessibility: {
    handled: ['`alt` is required by the types.', 'A picture that fails keeps its name.'],
    yours: ['Say what the picture shows, or pass `alt=""` for decoration.'],
  },
  usage: {
    use: ['Product photos, thumbnails, anything loaded over the network.'],
    avoid: ['A person. Use Avatar.', 'Icons. Use an SVG.'],
  },
  related: ['aspect-ratio', 'avatar', 'card'],
});
