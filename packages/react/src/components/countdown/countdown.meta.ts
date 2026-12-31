import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Countdown',
  category: 'dates',
  summary: 'The time until a moment, or a timer that starts, pauses and resets.',
  aliases: ['Timer', 'Stopwatch', 'Count down'],
  anatomy: `<Countdown to="2026-12-31T23:00:00Z" />

<Timer duration={300}>
  <TimerDisplay />
  <TimerSegments />
  <TimerToggle />
  <TimerReset />
</Timer>`,
  parts: ['Countdown', 'Timer', 'TimerDisplay', 'TimerSegments', 'TimerToggle', 'TimerReset'],
  motion: 'Pieces go out one by one as time passes, fill again when you reset, and come loose at zero.',
  examples: [
    { id: 'basic', title: 'To a moment' },
    { id: 'timer', title: 'Timer', description: 'Start, pause and reset. The pieces show how much is left.' },
    { id: 'units', title: 'Units and sizes', description: 'Show only the units that matter. At zero the blocks come loose.' },
  ],
  keyboard: [{ keys: ['Enter', 'Space'], does: 'Starts, pauses or resets from the buttons.' }],
  accessibility: {
    handled: [
      'The time is a `timer`, which is read when you go to it and never interrupts.',
      'Ten minutes, one minute, ten seconds and the end are announced.',
      'It is read from the clock, so it is right after a sleeping tab.',
    ],
    yours: [
      'Give each countdown a name with `aria-label` when there is more than one.',
      'Where time runs out on a task, let people ask for more.',
    ],
  },
  usage: {
    use: ['A sale, an opening or a launch.', 'A task with a length, such as packing or a break.'],
    avoid: ['How long ago something happened. Use Relative time.'],
  },
  related: ['relative-time', 'progress', 'number-ticker'],
});
