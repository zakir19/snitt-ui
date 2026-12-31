import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Gauge',
  category: 'charts',
  summary: 'A dial for one reading that moves both ways, with levels said in words.',
  aliases: ['Speedometer', 'Dial', 'RadialGauge'],
  anatomy: `<Gauge
  label="Warehouse temperature"
  value={18}
  min={0}
  max={40}
  thresholds={[{ from: 0, label: 'Too cold', tone: 'info' }, { from: 15, label: 'Good', tone: 'success' }]}
/>`,
  parts: ['Gauge'],
  motion: 'When the reading changes, the needle swings to it and settles, and the segments light as it passes.',
  examples: [
    { id: 'basic', title: 'With levels', description: 'Each level has a word, a colour and an arc around the dial.' },
    { id: 'live', title: 'A reading that moves', description: 'The needle follows each new value from where it is.' },
    { id: 'sizes', title: 'Sizes and no levels' },
    { id: 'empty', title: 'No reading yet', description: 'Pass `null` while there is nothing to show.' },
  ],
  accessibility: {
    handled: [
      'It is a meter to screen readers, and the level is part of the value text.',
      'Crossing into another level is announced. Changes inside a level are not.',
      'Levels are written out, so colour is never the only sign.',
    ],
    yours: ['Give it a `label` or an `aria-label`.'],
  },
  usage: {
    use: ['One current reading where where it sits in the range matters: a temperature, a score, a load.'],
    avoid: ['How much of a quota is used. Use `Meter`.', 'Work that is under way. Use `ProgressCircle`.'],
  },
  related: ['meter', 'progress-circle', 'stat'],
});
