import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Countdown, Timer, TimerDisplay, TimerReset, TimerSegments, TimerToggle } from './countdown.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const now = Date.parse('2026-06-10T14:00:00Z');
const units = () => [...document.querySelectorAll('[data-slot="countdown-unit"]')].map((node) => node.textContent);
const display = page.getByRole('timer', { name: 'Time left' });
const lit = () => document.querySelectorAll('[data-slot="timer-segment"][data-lit]').length;
const clock = () => vi.useFakeTimers({ now, toFake: ['setTimeout', 'clearTimeout', 'Date'] });
/** Lets time pass, then lets React draw: polling with fake timers would move the clock on. */
const pass = async (milliseconds: number) => {
  await vi.advanceTimersByTimeAsync(milliseconds);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
};
/** Waits for React to draw it, without moving the clock: a busy machine can need more than two frames. */
const shows = async (read: () => unknown, wanted: unknown, when: string) => {
  for (let frame = 0; frame < 120 && read() !== wanted; frame++) await new Promise(requestAnimationFrame);
  expect(read(), when).toBe(wanted);
};
const said = () => document.querySelector('[data-snitt-announcer="polite"]')?.textContent;

afterEach(() => {
  vi.useRealTimers();
});

describe('Countdown', () => {
  it('splits the time into units and says it in words', async () => {
    await render(<Countdown to={now + (2 * 86_400 + 3 * 3600 + 61) * 1000} now={now} />);
    expect(units()[0]).toContain('days');
    expect(units()[1]).toContain('hours');
    expect(units()[2]).toContain('minute');
    await expect.element(display).toMatchTextContent('2 days, 3 hours, 1 minute, and 1 second');
  });

  it('gives the first unit everything above it', async () => {
    await render(<Countdown to={now + 30 * 3600 * 1000} now={now} units={['hours', 'minutes']} />);
    expect(units()[0]).toContain('30');
  });

  it('runs from the clock, completes once and announces the marks', async () => {
    clock();
    const onComplete = vi.fn();
    await render(<Countdown to={now + 62_000} units={['minutes', 'seconds']} onComplete={onComplete} />);
    await expect.element(display).toMatchTextContent('1 minute and 2 seconds');
    await pass(2000);
    await expect.poll(said).toBe('1 minute left');
    await pass(61_000);
    await expect.element(display).toMatchTextContent('Time is up');
    await expect.element(display).toHaveAttribute('data-done');
    await pass(5000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('Timer', () => {
  function Basic(props: { duration?: number; onComplete?: () => void }) {
    return (
      <Timer duration={props.duration ?? 10} onComplete={props.onComplete}>
        <TimerDisplay />
        <TimerSegments count={10} />
        <TimerToggle />
        <TimerReset />
      </Timer>
    );
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  /** Presses and waits for React to answer before any time is let pass. */
  const press = async (name: string, then: string) => {
    (button(name).element() as HTMLButtonElement).click();
    await expect.element(button(then)).toBeInTheDocument();
  };

  it('starts, pauses, resumes and resets without losing or gaining time', async () => {
    clock();
    await render(<Basic />);
    await expect.element(display).toHaveTextContent('00:10');
    await expect.element(button('Reset')).toHaveAttribute('aria-disabled', 'true');
    // Read straight from the page: a retrying assertion would move the fake clock.
    const read = () => display.element().textContent;
    await press('Start', 'Pause');
    await pass(3000);
    await shows(read, '00:07', 'after three seconds');
    await shows(lit, 7, 'segments after three seconds');
    await press('Pause', 'Resume');
    await pass(20_000);
    expect(read(), 'paused').toBe('00:07');
    await press('Resume', 'Pause');
    await pass(1000);
    await shows(read, '00:06', 'resumed');
    (button('Reset').element() as HTMLButtonElement).click();
    await expect.element(display).toHaveTextContent('00:10');
    await expect.poll(lit).toBe(10);
    await expect.element(button('Start')).toBeInTheDocument();
  });

  it('stops at zero, says so once and can start again', async () => {
    clock();
    const onComplete = vi.fn();
    await render(<Basic duration={3} onComplete={onComplete} />);
    await press('Start', 'Pause');
    await pass(10_000);
    await expect.element(display).toHaveTextContent('00:00');
    await expect.poll(() => onComplete.mock.calls.length).toBe(1);
    await expect.poll(lit).toBe(0);
    await press('Start', 'Pause');
    await pass(1000);
    await expect.element(display).toHaveTextContent('00:02');
  });

  it('works from the keyboard and keeps focus on reset', async () => {
    await render(<Basic />);
    button('Start').element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Pause')).toHaveFocus();
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await expect.element(button('Reset')).toHaveFocus();
  });

  it('does not announce a mark when the duration is changed', async () => {
    const screen = await render(<Basic duration={3600} />);
    // The announcer outlives a test, so something older may still be in it.
    const before = said() ?? '';
    await screen.rerender(<Basic duration={30} />);
    await expect.element(display).toHaveTextContent('00:30');
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(said() ?? '').toBe(before);
  });

  it('says the time that is really left after a long sleep', async () => {
    clock();
    await render(<Basic duration={700} />);
    await press('Start', 'Pause');
    await pass(400_000);
    await expect.poll(said).toBe('5 minutes left');
  });

  it('can be controlled, shows hours and resets when the duration changes', async () => {
    function Controlled() {
      const [running, setRunning] = useState(false);
      const [duration, setDuration] = useState(3661);
      return (
        <>
          <Timer duration={duration} running={running} onRunningChange={() => {}}>
            <TimerDisplay />
            <TimerToggle />
          </Timer>
          <button onClick={() => setRunning(true)}>Go</button>
          <button onClick={() => setDuration(5)}>Shorter</button>
        </>
      );
    }
    await render(<Controlled />);
    await expect.element(display).toHaveTextContent('1:01:01');
    await button('Start').click();
    await expect.element(button('Start')).toBeInTheDocument();
    await button('Shorter').click();
    await expect.element(display).toHaveTextContent('00:05');
  });
});
