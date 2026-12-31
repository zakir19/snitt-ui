import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations, settled } from '../../../test/a11y.ts';
import { EventCalendar, type CalendarEvent } from './event-calendar.tsx';
import {
  daysOf,
  fitLanes,
  inLane,
  packColumns,
  packLanes,
  resizeEvent,
  segmentsOn,
  shiftEvent,
  stamp,
} from './layout.ts';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const at = (id: string, start: string, end: string): CalendarEvent => ({ id, title: id, start, end });
const hours = (id: string, from: string, to: string): CalendarEvent => at(id, `2026-06-10T${from}`, `2026-06-10T${to}`);
const packed = (...events: CalendarEvent[]) =>
  Object.fromEntries(
    packColumns(segmentsOn(events, '2026-06-10')).map((item) => [item.event.id, [item.column, item.columns, item.span]]),
  );
const week = ['08', '09', '10', '11', '12', '13', '14'].map((day) => `2026-06-${day}`);

describe('layout', () => {
  it('carries minutes into the days around', () => {
    expect(stamp('2026-06-30', 1500)).toBe('2026-07-01T01:00');
    expect(stamp('2026-03-01', -15)).toBe('2026-02-28T23:45');
  });

  it('knows which days an event touches', () => {
    expect(daysOf(at('a', '2026-06-10T22:00', '2026-06-11T00:00'))).toEqual({ first: '2026-06-10', last: '2026-06-10' });
    expect(daysOf(at('a', '2026-06-10T22:00', '2026-06-11T02:00'))).toEqual({ first: '2026-06-10', last: '2026-06-11' });
    expect(daysOf(at('a', '2026-06-10', '2026-06-12'))).toEqual({ first: '2026-06-10', last: '2026-06-12' });
    expect(inLane(at('a', '2026-06-10T09:00', '2026-06-11T09:00'))).toBe(true);
    expect(inLane(at('a', '2026-06-10T22:00', '2026-06-11T02:00'))).toBe(false);
  });

  it('splits an event over midnight between its two days', () => {
    const night = at('night', '2026-06-10T22:00', '2026-06-11T02:00');
    expect(segmentsOn([night], '2026-06-10')[0]).toMatchObject({ from: 1320, to: 1440, endsAfter: true });
    expect(segmentsOn([night], '2026-06-11')[0]).toMatchObject({ from: 0, to: 120, startsBefore: true });
    expect(segmentsOn([night], '2026-06-12')).toEqual([]);
  });

  it('shares the width between events that overlap', () => {
    expect(packed(hours('a', '09:00', '10:00'), hours('b', '09:30', '10:30'))).toEqual({ a: [0, 2, 1], b: [1, 2, 1] });
    // Touching end to start is not overlapping.
    expect(packed(hours('a', '09:00', '10:00'), hours('b', '10:00', '11:00'))).toEqual({ a: [0, 1, 1], b: [0, 1, 1] });
  });

  it('reuses a column that is free again and widens into free ones', () => {
    expect(
      packed(hours('long', '09:00', '13:00'), hours('a', '09:00', '10:00'), hours('b', '09:00', '10:00'), hours('later', '11:00', '12:00')),
    ).toEqual({ long: [0, 3, 1], a: [1, 3, 1], b: [2, 3, 1], later: [1, 3, 2] });
  });

  it('counts the drawn height of a very short event as taken', () => {
    expect(packed(hours('a', '09:00', '09:05'), hours('b', '09:10', '10:00'))).toEqual({ a: [0, 2, 1], b: [1, 2, 1] });
  });

  it('puts long bars first and cuts them at the week', () => {
    const bars = packLanes(
      [at('short', '2026-06-08', '2026-06-08'), at('long', '2026-06-05', '2026-06-10'), at('other', '2026-06-11', '2026-06-20')],
      week,
    );
    expect(bars.map((bar) => [bar.event.id, bar.start, bar.span, bar.lane, bar.startsBefore, bar.endsAfter])).toEqual([
      ['long', 0, 3, 0, true, false],
      ['short', 0, 1, 1, false, false],
      ['other', 3, 4, 0, false, true],
    ]);
  });

  it('gives the last row of a full day to the more link', () => {
    const events = ['a', 'b', 'c', 'd'].map((id) => at(id, '2026-06-09', '2026-06-09'));
    const { shown, hidden } = fitLanes(packLanes(events, week), 7, 3);
    expect(shown.map((bar) => bar.event.id)).toEqual(['a', 'b']);
    expect(hidden).toEqual([0, 2, 0, 0, 0, 0, 0]);
    expect(fitLanes(packLanes(events.slice(0, 3), week), 7, 3).shown).toHaveLength(3);
  });

  it('copes with a thousand events', () => {
    const many = Array.from({ length: 1000 }, (_, index) => hours(`e${index}`, '09:00', '10:00'));
    expect(packColumns(segmentsOn(many, '2026-06-10'))[999]).toMatchObject({ columns: 1000 });
  });

  it('moves and resizes without losing the length or turning inside out', () => {
    const event = hours('a', '09:00', '10:00');
    expect(shiftEvent(event, 1, 30)).toMatchObject({ start: '2026-06-11T09:30', end: '2026-06-11T10:30' });
    expect(shiftEvent(at('b', '2026-06-30', '2026-07-01'), 1)).toMatchObject({ start: '2026-07-01', end: '2026-07-02' });
    expect(resizeEvent(event, 0, -600, 15).end).toBe('2026-06-10T09:15');
    expect(resizeEvent(at('b', '2026-06-10', '2026-06-12'), -9, 0, 15).end).toBe('2026-06-10');
  });
});

const events: CalendarEvent[] = [
  { id: 'count', title: 'Stock count', start: '2026-06-10T09:00', end: '2026-06-10T10:00' },
  { id: 'leave', title: 'Maja on leave', start: '2026-06-15', end: '2026-06-16' },
];

const show = (props: Partial<Parameters<typeof EventCalendar>[0]> = {}) =>
  render(<EventCalendar defaultEvents={events} defaultDate="2026-06-10" now="2026-06-10T11:00" {...props} />);

const button = (name: string | RegExp) => page.getByRole('button', { name });
const said = () => document.querySelector('[data-snitt-announcer="polite"]')?.textContent ?? '';
const eventNode = (id: string) => document.querySelector<HTMLElement>(`[data-event-id="${id}"]`)!;
const dayCell = (day: string) => document.querySelector<HTMLElement>(`[data-drop="day"][data-day="${day}"]`)!;

/** A mouse drag, told the way the browser tells it. */
async function drag(from: Element, to: { x: number; y: number }, start?: { x: number; y: number }): Promise<void> {
  const box = from.getBoundingClientRect();
  const origin = start ?? { x: box.left + 5, y: box.top + 5 };
  const send = (target: EventTarget, type: string, point: { x: number; y: number }) =>
    target.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: point.x, clientY: point.y }),
    );
  send(from, 'pointerdown', origin);
  send(window, 'pointermove', { x: (origin.x + to.x) / 2, y: (origin.y + to.y) / 2 });
  await new Promise(requestAnimationFrame);
  send(window, 'pointermove', to);
  await new Promise(requestAnimationFrame);
  send(window, 'pointerup', to);
}

const centre = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

describe('EventCalendar', () => {
  it('is a month grid with one day in the tab order, walked by arrows', async () => {
    await show();
    await expect.element(page.getByRole('grid', { name: 'June 2026' })).toBeInTheDocument();
    const day = (number: number) => button(new RegExp(`June ${number}, 2026`));
    await expect.element(day(10)).toHaveAttribute('tabindex', '0');
    (day(10).element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(day(17)).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowUp}{Home}');
    await expect.element(day(7)).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(day(13)).toHaveFocus();
    await userEvent.keyboard('{PageDown}');
    await expect.element(page.getByRole('heading', { name: 'July 2026' })).toBeVisible();
    await userEvent.keyboard('{PageUp}{Enter}');
    await expect.element(page.getByRole('heading', { name: /June 13/ })).toBeVisible();
  });

  it('reads an event with its time and opens it on Enter', async () => {
    const onEventSelect = vi.fn();
    await show({ onEventSelect });
    const count = button(/Stock count.*Wed, Jun 10/);
    (count.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(onEventSelect).toHaveBeenCalledWith(events[0]);
  });

  it('picks an event up with Space, moves it and drops it, saying so', async () => {
    const onEventsChange = vi.fn();
    const onEventSelect = vi.fn();
    await show({ onEventsChange, onEventSelect });
    (button(/Stock count/).element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
    expect(eventNode('count').hasAttribute('data-held')).toBe(true);
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect.poll(said).toContain('Jun 18');
    await expect.element(button(/Stock count.*Thu, Jun 18/)).toHaveFocus();
    expect(onEventsChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onEventsChange.mock.calls[0]![1]).toMatchObject({ start: '2026-06-18T09:00', end: '2026-06-18T10:00' });
    await expect.element(button(/Stock count.*Thu, Jun 18/)).toHaveFocus();
    expect(onEventSelect).not.toHaveBeenCalled();
  });

  it('puts an event back on Escape, and follows it into the next month', async () => {
    const onEventsChange = vi.fn();
    await show({ onEventsChange });
    (button(/Stock count/).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    await expect.element(page.getByRole('heading', { name: 'July 2026' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(onEventsChange).not.toHaveBeenCalled();
    await expect.poll(said).toContain('put back');
  });

  it('puts a picked up event back when the focus is taken to nowhere', async () => {
    const onEventsChange = vi.fn();
    await show({ onEventsChange });
    (button(/Stock count/).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowRight}');
    await expect.element(button(/Stock count.*Thu, Jun 11/)).toHaveFocus();
    (document.activeElement as HTMLElement).blur();
    await expect.element(button(/Stock count.*Wed, Jun 10/)).toBeInTheDocument();
    expect(eventNode('count').hasAttribute('data-held')).toBe(false);
    expect(onEventsChange).not.toHaveBeenCalled();
  });

  it('adds nothing when the list of a full day is pressed beside its events', async () => {
    const onEventCreate = vi.fn();
    await show({ defaultEvents: ['a', 'b', 'c', 'd', 'e'].map((id) => hours(id, '09:00', '10:00')), onEventCreate });
    await button('3 more on Wednesday, June 10').click();
    await page.getByRole('dialog').getByText('Wednesday, June 10').click();
    // The tap is taken on release, which has happened by now.
    expect(onEventCreate).not.toHaveBeenCalled();
  });

  it('changes the time and the end from the keyboard in the week', async () => {
    const onEventsChange = vi.fn();
    await show({ defaultView: 'week', onEventsChange });
    (button(/Stock count/).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowDown}{Shift>}{ArrowDown}{ArrowDown}{/Shift} ');
    expect(onEventsChange.mock.calls[0]![1]).toMatchObject({ start: '2026-06-10T09:15', end: '2026-06-10T10:45' });
  });

  it('moves an event dragged to another day, and does not open it', async () => {
    const onEventsChange = vi.fn();
    const onEventSelect = vi.fn();
    await show({ onEventsChange, onEventSelect });
    await settled();
    await drag(eventNode('count').querySelector('button')!, centre(dayCell('2026-06-12')), centre(dayCell('2026-06-10')));
    await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
    expect(onEventsChange.mock.calls[0]![1]).toMatchObject({ start: '2026-06-12T09:00' });
    expect(document.querySelector('[data-ghost]')).toBeNull();
    expect(onEventSelect).not.toHaveBeenCalled();
  });

  it('drags and resizes over the hours in steps', async () => {
    const onEventsChange = vi.fn();
    await show({ defaultView: 'week', onEventsChange });
    await settled();
    const body = eventNode('count').querySelector('button')!;
    const start = centre(body);
    await drag(body, { x: start.x, y: start.y + 50 }, start);
    await expect.poll(() => onEventsChange.mock.calls.length).toBe(1);
    expect(onEventsChange.mock.calls[0]![1]).toMatchObject({ start: '2026-06-10T10:00', end: '2026-06-10T11:00' });
    await settled();
    const handle = eventNode('count').querySelector('[data-slot="event-calendar-resize"]')!;
    const grip = centre(handle);
    await drag(handle, { x: grip.x, y: grip.y + 24 }, grip);
    await expect.poll(() => onEventsChange.mock.calls.length).toBe(2);
    expect(onEventsChange.mock.calls[1]![1]).toMatchObject({ start: '2026-06-10T10:00', end: '2026-06-10T11:30' });
  });

  it('draws new events over days and over hours', async () => {
    const onEventCreate = vi.fn();
    const screen = await show({ onEventCreate });
    await settled();
    const cell = (day: string) => {
      const box = dayCell(day).getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.bottom - 6 };
    };
    await drag(dayCell('2026-06-18'), cell('2026-06-16'), cell('2026-06-18'));
    expect(onEventCreate).toHaveBeenLastCalledWith({ start: '2026-06-16', end: '2026-06-18', allDay: true });
    await screen.unmount();
    await show({ onEventCreate, defaultView: 'day' });
    await settled();
    const column = document.querySelector('[data-drop="time"]')!;
    const box = column.getBoundingClientRect();
    // The grid starts at seven and an hour is 48 pixels.
    const y = (hour: number) => box.top + (hour - 7) * 48 + 2;
    await drag(column, { x: box.left + 20, y: y(13) }, { x: box.left + 20, y: y(12) });
    expect(onEventCreate).toHaveBeenLastCalledWith({ start: '2026-06-10T12:00', end: '2026-06-10T13:15', allDay: false });
  });

  it('changes nothing when read only', async () => {
    const onEventsChange = vi.fn();
    await show({ readOnly: true, onEventsChange });
    (button(/Stock count/).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowRight}{Enter}');
    expect(onEventsChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slot="event-calendar-resize"]')).toBeNull();
  });

  it('lists a full day behind its more link', async () => {
    const full = ['a', 'b', 'c', 'd', 'e'].map((id) => hours(id, '09:00', '10:00'));
    await show({ defaultEvents: full });
    await button('3 more on Wednesday, June 10').click();
    await expect.element(page.getByRole('dialog')).toMatchTextContent('e');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it.each(['week', 'day', 'agenda'] as const)('has no violations in the %s view', async (view) => {
    await show({ defaultView: view });
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('reads a week as a list on a narrow screen', async () => {
    await page.viewport(360, 700);
    await show({ defaultView: 'week' });
    await expect.element(page.getByRole('radio', { name: 'Agenda' })).toBeChecked();
    expect(page.getByRole('radio', { name: 'Month' }).elements()).toHaveLength(0);
    await expect.element(button(/Stock count/)).toBeVisible();
    await page.viewport(1024, 768);
  });

  it('wraps titles where events share a narrow day', async () => {
    await page.viewport(760, 700);
    const three = ['Boot fitting', 'Supplier call', 'Tent workshop'].map((title) => ({ ...hours(title, '09:00', '11:00'), title }));
    await show({ defaultEvents: three, defaultView: 'week' });
    const [title, time] = [...eventNode('Boot fitting').querySelectorAll<HTMLElement>('span[dir=auto]')];
    expect(title!.scrollWidth).toBeLessThanOrEqual(title!.clientWidth);
    expect(title!.getBoundingClientRect().height).toBeGreaterThan(20);
    expect(time).not.toBeVisible();
    expect(title!.parentElement!.title).toBe('Boot fitting');
    await page.viewport(1024, 768);
  });

  it('keeps a long title inside its day', async () => {
    await show({ defaultEvents: [{ ...events[0]!, title: 'A very long stock count of every jacket in the warehouse' }] });
    await settled();
    const cell = dayCell('2026-06-10').getBoundingClientRect();
    expect(eventNode('count').getBoundingClientRect().right).toBeLessThanOrEqual(cell.right);
  });

  it('keeps a moved event in sight on a full day, with focus on it', async () => {
    const full = ['a', 'b', 'c', 'd'].map((id) => at(id, '2026-06-11T09:00', '2026-06-11T10:00'));
    await show({ defaultEvents: [...full, ...events] });
    (button(/Stock count/).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowRight}');
    await expect.element(button(/Stock count.*Thu, Jun 11/)).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(button(/Stock count.*Thu, Jun 11/)).toHaveFocus();
  });

  it('works controlled, reporting the view and the date it wants', async () => {
    const onViewChange = vi.fn();
    const onDateChange = vi.fn();
    await render(<EventCalendar events={events} view="month" date="2026-06-10" onViewChange={onViewChange} onDateChange={onDateChange} />);
    await button('Next').click();
    expect(onDateChange).toHaveBeenLastCalledWith('2026-07-10');
    await page.getByRole('radio', { name: 'Week' }).click();
    expect(onViewChange).toHaveBeenLastCalledWith('week');
    await expect.element(page.getByRole('heading', { name: 'June 2026' })).toBeVisible();
  });

  it('gives up a drag on Escape', async () => {
    const onEventsChange = vi.fn();
    await show({ onEventsChange });
    await settled();
    const body = eventNode('count').querySelector('button')!;
    const from = centre(body);
    const to = centre(dayCell('2026-06-12'));
    const send = (target: EventTarget, type: string, point: { x: number; y: number }) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: point.x, clientY: point.y }));
    send(body, 'pointerdown', from);
    send(window, 'pointermove', to);
    await expect.poll(() => document.querySelector('[data-ghost]')).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.querySelector('[data-ghost]')).toBeNull();
    send(window, 'pointerup', to);
    expect(onEventsChange).not.toHaveBeenCalled();
  });

  it('works with no events at all', async () => {
    await show({ defaultEvents: [], defaultView: 'agenda' });
    await expect.element(page.getByText('Nothing planned')).toBeVisible();
  });

  it('moves a dropped event without sliding it under reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await show();
      await settled();
      await drag(eventNode('count').querySelector('button')!, centre(dayCell('2026-06-12')), centre(dayCell('2026-06-10')));
      await expect.element(button(/Stock count.*Fri, Jun 12/)).toBeInTheDocument();
      expect(eventNode('count').getAnimations().filter((item) => item.playState === 'running' && !('transitionProperty' in item))).toHaveLength(0);
    } finally {
      await commands.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });
});
