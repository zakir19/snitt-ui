import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Avatar',
  category: 'data',
  summary: 'A person as a picture or initials, alone or in a stack.',
  aliases: ['Persona', 'UserAvatar', 'AvatarStack', 'Facepile'],
  anatomy: `<Avatar name="Maja Lindqvist">
  <AvatarImage src={photo} />
  <AvatarBadge status="online" />
</Avatar>`,
  parts: ['Avatar', 'AvatarImage', 'AvatarFallback', 'AvatarBadge', 'AvatarGroup', 'AvatarGroupCount'],
  motion:
    'Point at a face in a group and it lifts, the others part, and the cuts between them follow. New people slide in from the end.',
  examples: [
    { id: 'basic', title: 'Picture or initials', description: 'Give it a `name`. Initials and a steady colour come with it.' },
    { id: 'status', title: 'Status', description: 'Each status has its own shape, so it does not depend on colour.' },
    {
      id: 'group',
      title: 'A group',
      description: 'Point at one and the others part. The overlaps are cut out of the pictures, so any background works.',
    },
    { id: 'joining', title: 'Someone joins' },
    { id: 'sizes', title: 'Sizes' },
  ],
  accessibility: {
    handled: [
      'The name is what screen readers hear, for the picture and for the initials.',
      'A status is spoken and has its own shape.',
    ],
    yours: [
      'When the name is already written next to it, hide the avatar with `aria-hidden`.',
      'Name a group with `aria-label`.',
    ],
  },
  usage: {
    use: ['Showing who wrote, owns or is looking at something.'],
    avoid: ['A product or file picture. Use `Image`.'],
  },
  related: ['item', 'badge', 'image'],
});
