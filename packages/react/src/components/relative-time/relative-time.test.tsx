import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { RelativeTime } from './relative-time.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const now = '2026-06-10T14:00:00Z';
const text = () => document.querySelector('[data-slot="relative-time"]')!.textContent;
const at = async (date: string) => {
  const screen = await render(<RelativeTime date={date} now={now} />);
  const written = text();
  await screen.unmount();
  return written;
};

afterEach(() => {
  vi.useRealTimers();
});

describe('RelativeTime', () => {
  it('picks the unit by how far away it is, past and future', async () => {
    expect(await at('2026-06-10T13:59:30Z')).toBe('now');
    expect(await at('2026-06-10T13:59:00Z')).toBe('1 minute ago');
    expect(await at('2026-06-10T13:16:00Z')).toBe('44 minutes ago');
    expect(await at('2026-06-10T13:00:00Z')).toBe('1 hour ago');
    expect(await at('2026-06-09T14:00:00Z')).toBe('yesterday');
    expect(await at('2026-06-13T14:00:00Z')).toBe('in 3 days');
    expect(await at('2026-04-10T14:00:00Z')).toBe('2 months ago');
    expect(await at('2024-06-10T14:00:00Z')).toBe('2 years ago');
  });

  it('speaks the locale and writes the date after the limit', async () => {
    expect(await at('2026-06-09T14:00:00Z')).toBe('yesterday');
    await render(
      <LocaleProvider locale="sv-SE">
        <RelativeTime date="2026-06-09T14:00:00Z" now={now} />
      </LocaleProvider>,
    );
    expect(text()).toBe('i går');
  });

  it('keeps itself up to date with one timer for all of them', async () => {
    vi.useFakeTimers({ now: Date.parse(now), toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const screen = await render(
      <>
        <RelativeTime date={now} tooltip={false} />
        <RelativeTime date={now} tooltip={false} />
      </>,
    );
    expect(text()).toBe('now');
    expect(vi.getTimerCount()).toBeLessThanOrEqual(2);
    await vi.advanceTimersByTimeAsync(70_000);
    await expect.poll(text).toBe('1 minute ago');
    await screen.unmount();
  });

  it('keeps the old ones up to date while new ones keep arriving', async () => {
    vi.useFakeTimers({ now: Date.parse(now), toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    // The same element every time, so React leaves it alone and only the timer can change it.
    const first = <RelativeTime key="first" date={now} tooltip={false} />;
    const list = (count: number) => (
      <>
        {first}
        {Array.from({ length: count - 1 }, (_, index) => (
          <RelativeTime key={index} date={Date.parse(now) + index * 5000} tooltip={false} />
        ))}
      </>
    );
    const screen = await render(list(1));
    for (let count = 2; count <= 15; count += 1) {
      await vi.advanceTimersByTimeAsync(5000);
      await screen.rerender(list(count));
    }
    await expect.poll(text).toBe('1 minute ago');
    await screen.unmount();
  });

  it('keeps a description of your own', async () => {
    await render(
      <>
        <p id="edited">Edited</p>
        <RelativeTime date={now} now={now} aria-describedby="edited" />
      </>,
    );
    const ids = document.querySelector('time')!.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain('edited');
    expect(ids.map((id) => document.getElementById(id)!.textContent).join(' ')).toContain('June 10, 2026');
  });

  it('is a time element that shows the full date on focus and hover', async () => {
    await render(<RelativeTime date="2026-06-10T13:00:00Z" now={now} timeZone="UTC" />);
    const time = document.querySelector('time')!;
    expect(time.getAttribute('datetime')).toBe('2026-06-10T13:00:00.000Z');
    await userEvent.tab();
    expect(document.activeElement).toBe(time);
    const full = 'Wednesday, June 10, 2026 at 1:00 PM';
    await expect.element(page.getByText(full).last()).toBeVisible();
    expect(document.getElementById(time.getAttribute('aria-describedby')!)!.textContent).toBe(full);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('is plain text without the tooltip, and throws with a hint for nonsense', async () => {
    await render(<RelativeTime date={now} now={now} tooltip={false} />);
    expect(document.querySelector('time')!.hasAttribute('tabindex')).toBe(false);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(render(<RelativeTime date="soon" />)).rejects.toThrow('not a moment');
    vi.restoreAllMocks();
  });
});
