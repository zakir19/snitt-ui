import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Meter',
  category: 'feedback',
  summary: 'How much of something is used, in one value or named parts, with levels said in words.',
  aliases: ['Gauge', 'QuotaBar', 'UsageBar', 'StorageBar'],
  anatomy: `<Meter value={82}>
  <MeterLabel>Storage</MeterLabel>
  <MeterValue />
</Meter>`,
  parts: ['Meter', 'MeterLabel', 'MeterValue'],
  motion:
    'When the amount changes, the pieces light or go out one after the next, named parts slide to their new share, and the number rolls.',
  examples: [
    { id: 'basic', title: 'With levels', description: 'A threshold changes the colour and says why.' },
    { id: 'segments', title: 'Named parts', description: 'Each part gets a colour and a line in the legend.' },
    { id: 'format', title: 'Money and units', description: 'Pass `format`, `min` and `max` for anything that is not a percentage.' },
  ],
  accessibility: {
    handled: [
      'It is a meter to screen readers, and the level is part of the value text.',
      'Levels are written out and have an icon, so colour is never the only sign.',
    ],
    yours: ['Give it a `MeterLabel` or an `aria-label`.'],
  },
  usage: {
    use: ['A measured amount with a fixed limit: storage, budget, seats.'],
    avoid: ['Work that is under way. Use `Progress`.'],
  },
  related: ['progress', 'progress-circle', 'stat'],
});
