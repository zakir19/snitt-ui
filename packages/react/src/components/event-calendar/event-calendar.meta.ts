import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Event calendar',
  category: 'dates',
  summary: 'Events on a month, a week, a day or in a list, that can be drawn, moved and resized.',
  aliases: ['Scheduler', 'FullCalendar', 'BigCalendar', 'Agenda'],
  anatomy: `<EventCalendar
  events={events}
  onEventsChange={setEvents}
  onEventSelect={open}
  onEventCreate={add}
/>

<EventCalendar events={events}>
  <EventCalendarToolbar />
  <EventCalendarContent />
</EventCalendar>`,
  parts: ['EventCalendar', 'EventCalendarToolbar', 'EventCalendarContent'],
  motion:
    'An event you drag lifts loose, leaves its slot cut out and lands with the speed of your hand. Changing month or week slides the way time goes.',
  examples: [
    { id: 'basic', title: 'Month', description: 'Press an event, drag it to another day, or draw over empty days to add one.' },
    { id: 'week', title: 'Week', description: 'Overlapping events share the width. Drag to move, pull the lower edge to change the end.' },
    { id: 'agenda', title: 'Agenda', description: 'A list by day. Narrow screens show this for weeks and months by themselves.' },
    { id: 'readonly', title: 'Read only', description: 'For a schedule people look at and do not change.' },
  ],
  keyboard: [
    { keys: ['ArrowLeft'], does: 'In the month, moves to the day before. On a picked up event, moves it a day.' },
    { keys: ['ArrowRight'], does: 'In the month, moves to the day after. On a picked up event, moves it a day.' },
    { keys: ['ArrowUp'], does: 'A week back in the month. On a picked up event, earlier.' },
    { keys: ['ArrowDown'], does: 'A week on in the month. On a picked up event, later.' },
    { keys: ['Home'], does: 'Moves to the first day of the week.' },
    { keys: ['End'], does: 'Moves to the last day of the week.' },
    { keys: ['PageUp'], does: 'Shows the month before.' },
    { keys: ['PageDown'], does: 'Shows the month after.' },
    { keys: ['Enter'], does: 'Opens the day or the event. Drops a picked up event.' },
    { keys: ['Shift', 'Enter'], does: 'Adds an event on the focused day.' },
    { keys: ['Space'], does: 'Picks up an event, and drops it.' },
    { keys: ['Shift', 'ArrowDown'], does: 'Makes a picked up event end later.' },
    { keys: ['Escape'], does: 'Puts a picked up event back.' },
  ],
  accessibility: {
    handled: [
      'Events can be moved and resized with the keyboard, and each step is announced.',
      'Each event is read with its title, day and time.',
      'The month is a grid with one tab stop for the days.',
    ],
    yours: [
      'Offer a button and a form for new events. Drawing is a shortcut.',
      'Do not let the tone be the only sign of a kind of event: say it in the title or elsewhere.',
    ],
  },
  usage: {
    use: ['Things with a time that people need to see side by side: shifts, bookings, deliveries.'],
    avoid: ['Picking a date. Use `Calendar` or `DatePicker`.'],
  },
  related: ['calendar', 'date-picker', 'timeline'],
});
