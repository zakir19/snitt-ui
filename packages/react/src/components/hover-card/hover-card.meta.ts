import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Hover card',
  category: 'overlays',
  summary: 'A preview of what is behind a link, shown when the pointer rests on it.',
  aliases: ['Preview card', 'PreviewTrigger', 'Link preview'],
  anatomy: `<HoverCard>
  <HoverCardTrigger href="/customers/maja">Maja Lindqvist</HoverCardTrigger>
  <HoverCardContent>12 orders since 2024.</HoverCardContent>
</HoverCard>`,
  parts: ['HoverCard', 'HoverCardTrigger', 'HoverCardContent'],
  motion:
    'The card peels away from its link like a sheet from a stack. Move to the next link and the same card travels there.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'The card peels away from the link, and the pointer can travel into it.' },
    { id: 'travel', title: 'Several links, one card', description: 'With a handle the card moves along and changes size.' },
    { id: 'sides', title: 'Above the link' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Shows the card of the link that takes focus.' },
    { keys: ['Escape'], does: 'Hides the card.' },
    { keys: ['Enter'], does: 'Follows the link.' },
  ],
  accessibility: {
    handled: ['Shows on focus as well as hover.', 'Escape hides it without moving focus.'],
    yours: [
      'Screen reader and touch users will not see the card. Everything in it must also be on the page the link goes to.',
    ],
  },
  usage: {
    use: ['A glance at a person, product or order before deciding to open it.'],
    avoid: ['Actions or anything required. Use Popover.', 'A short label. Use Tooltip.'],
  },
  related: ['popover', 'tooltip'],
});
