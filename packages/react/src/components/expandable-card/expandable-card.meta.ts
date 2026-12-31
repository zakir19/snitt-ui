import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Expandable card',
  category: 'overlays',
  summary: 'A card that opens into a window with the whole story, and goes back into its place.',
  aliases: ['ExpandingCard', 'MorphingDialog', 'CardModal', 'SharedElement', 'AppStoreCard'],
  anatomy: `<ExpandableCard>
  <ExpandableCardTrigger>
    <ExpandableCardMedia><img src="/jacket.jpg" alt="" /></ExpandableCardMedia>
    <ExpandableCardHeader>
      <ExpandableCardTitle>Shell jacket</ExpandableCardTitle>
      <ExpandableCardDescription>Waterproof, 320 g</ExpandableCardDescription>
    </ExpandableCardHeader>
  </ExpandableCardTrigger>
  <ExpandableCardContent>
    <ExpandableCardMedia><img src="/jacket.jpg" alt="" /></ExpandableCardMedia>
    <ExpandableCardHeader>
      <ExpandableCardTitle>Shell jacket</ExpandableCardTitle>
      <ExpandableCardDescription>Waterproof, 320 g</ExpandableCardDescription>
    </ExpandableCardHeader>
    <ExpandableCardBody>Three layers, taped seams.</ExpandableCardBody>
  </ExpandableCardContent>
</ExpandableCard>`,
  parts: [
    'ExpandableCard',
    'ExpandableCardTrigger',
    'ExpandableCardMedia',
    'ExpandableCardHeader',
    'ExpandableCardTitle',
    'ExpandableCardDescription',
    'ExpandableCardContent',
    'ExpandableCardBody',
  ],
  motion:
    'Press a card and it opens from where it is: the picture and the title travel to their new places and the rest follows. Close it and everything goes back into the card.',
  examples: [
    { id: 'basic', title: 'Products', description: 'Give the card and the window the same picture and title.' },
    { id: 'text', title: 'Without a picture', description: 'The title still travels.' },
    { id: 'controlled', title: 'Controlled', description: 'Hold `open` to close it after an action.' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Opens the focused card.' },
    { keys: ['Escape'], does: 'Closes the window.' },
    { keys: ['Tab'], does: 'Moves to the next control and wraps around inside the window.' },
  ],
  accessibility: {
    handled: [
      'The card is one button named by its title, and the window is a dialog named the same way.',
      'Focus moves into the window and goes back to the card when it closes.',
      'With reduced motion the window fades in place.',
    ],
    yours: ['Give the picture an empty `alt` when the title already says what it shows.'],
  },
  usage: {
    use: ['A short overview that has more behind it: a product, a person, an article.'],
    avoid: [
      'Cards with several actions of their own. Use Card with buttons.',
      'Content people want to link to. Give it a page.',
    ],
  },
  related: ['card', 'dialog', 'lightbox'],
});
