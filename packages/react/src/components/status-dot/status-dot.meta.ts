import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Status dot',
  category: 'feedback',
  summary: 'Online, away, busy or offline, told apart by shape and colour.',
  aliases: ['PresenceIndicator', 'Presence', 'OnlineIndicator'],
  anatomy: `<StatusDot status="online" />`,
  parts: ['StatusDot'],
  motion:
    'One shape grows into the next, with a single ripple that says it changed.',
  examples: [
    { id: 'basic', title: 'Staff list', description: 'With the word beside it, pass `label=""` so it is not read twice.' },
    { id: 'change', title: 'When it changes', description: 'The shape turns into the next one and ripples once.' },
    { id: 'alone', title: 'On its own', description: 'Without text it names itself.' },
  ],
  accessibility: {
    handled: ['Each status has its own shape, so none depends on colour.'],
    yours: ['Write the status in text where there is room.'],
  },
  related: ['avatar', 'badge', 'status-icon'],
});
