import { describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Timeline, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from './timeline.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Events({ names, ...props }: { names: string[] } & React.ComponentProps<typeof Timeline>) {
  return (
    <Timeline aria-label="History" {...props}>
      {names.map((name) => (
        <TimelineItem key={name}>
          <TimelineMarker />
          <TimelineTitle>{name}</TimelineTitle>
        </TimelineItem>
      ))}
    </Timeline>
  );
}

const items = () => [...document.querySelectorAll('[data-slot="timeline-item"]:not([data-ghost])')];
const running = () => document.getAnimations().length;

describe('Timeline', () => {
  it('is a named ordered list, and cuts no line after the last event', async () => {
    await render(<Events names={['A', 'B']} />);
    await expect.element(page.getByRole('list', { name: 'History' })).toBeInTheDocument();
    expect(page.getByRole('listitem').elements()).toHaveLength(2);
    const [first, last] = items().map((item) => getComputedStyle(item.querySelector('[data-slot="timeline-line"]')!).display);
    expect(first).not.toBe('none');
    expect(last).toBe('none');
  });

  it('keeps history still and moves only when something is added', async () => {
    const screen = await render(<Events names={['A', 'B']} />);
    expect(running()).toBe(0);
    await screen.rerender(<Events names={['C', 'A', 'B']} />);
    await expect.poll(running).toBeGreaterThan(0);
    await settled();
    expect(items().map((item) => item.textContent)).toEqual(['C', 'A', 'B']);
  });

  it('does not move anything with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    const screen = await render(<Events names={['A']} />);
    await screen.rerender(<Events names={['B', 'A']} />);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const moved = document.getAnimations().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes());
    expect(moved.filter((frame) => 'translate' in frame || 'scale' in frame)).toEqual([]);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('writes dates for the locale without shifting them', async () => {
    await render(
      <LocaleProvider locale="sv-SE">
        <TimelineTime dateTime="2026-06-10" />
        <TimelineTime dateTime="2026-06-10T23:30" />
      </LocaleProvider>,
    );
    const [day, moment] = [...document.querySelectorAll('time')].map((time) => time.textContent);
    expect(day).toBe('10 juni 2026');
    expect(moment).toContain('23:30');
  });

  it('lays out in a row when wide and stacks when narrow', async () => {
    const screen = await render(
      <div style={{ width: 700 }}>
        <Events names={['A', 'B']} orientation="horizontal" />
      </div>,
    );
    const tops = () => items().map((item) => item.getBoundingClientRect().top);
    await expect.poll(() => tops()[1]! - tops()[0]!).toBe(0);
    await screen.rerender(
      <div style={{ width: 300 }}>
        <Events names={['A', 'B']} orientation="horizontal" />
      </div>,
    );
    await expect.poll(() => tops()[1]! - tops()[0]!).toBeGreaterThan(0);
  });
});
