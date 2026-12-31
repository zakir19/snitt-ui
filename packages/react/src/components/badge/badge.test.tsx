import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Badge, CountBadge } from './badge.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const badge = () => document.querySelector('[data-slot=count-badge]') as HTMLElement;
const bell = () => page.getByRole('button', { name: 'Notifications' });
const counted = (count: number, max?: number) => (
  <CountBadge count={count} max={max}>
    <button type="button" aria-label="Notifications">
      N
    </button>
  </CountBadge>
);

describe('Badge', () => {
  it('cuts a long word off instead of spilling', async () => {
    await render(
      <div style={{ width: 80 }}>
        <Badge>Waiting for the customer to answer</Badge>
      </div>,
    );
    const element = document.querySelector('[data-slot=badge]') as HTMLElement;
    expect(element.getBoundingClientRect().width).toBeLessThanOrEqual(80);
  });

  it('can be your link', async () => {
    await render(<Badge render={<a href="#due" />}>Due</Badge>);
    await expect.element(page.getByRole('link', { name: 'Due' })).toHaveAttribute('data-slot', 'badge');
  });
});

describe('CountBadge', () => {
  it('describes the button it sits on', async () => {
    await render(counted(3));
    await expect.element(bell()).toHaveAccessibleDescription('3 new');
    expect(await findViolations()).toEqual([]);
  });

  it('takes the plural form for one and for several', async () => {
    const labels = { badge: { new: { one: '{count} ny sak', other: '{count} nya saker' } } };
    const view = (count: number) => (
      <LocaleProvider locale="sv-SE" labels={labels}>
        {counted(count)}
      </LocaleProvider>
    );
    const { rerender } = await render(view(1));
    await expect.element(bell()).toHaveAccessibleDescription('1 ny sak');
    await rerender(view(128));
    await expect.element(bell()).toHaveAccessibleDescription('99+ nya saker');
  });

  it('stops at the maximum', async () => {
    await render(counted(128));
    await expect.element(bell()).toHaveAccessibleDescription('99+ new');
    expect(badge().textContent).toContain('99+');
  });

  it('leaves and closes the gap at zero', async () => {
    const { rerender } = await render(counted(2));
    const notch = () => (badge().previousElementSibling as HTMLElement).style.getPropertyValue('--snitt-notch-w');
    expect(notch()).not.toBe('0px');
    await rerender(counted(0));
    await expect.element(bell()).not.toHaveAccessibleDescription();
    await settled();
    expect(getComputedStyle(badge()).visibility).toBe('hidden');
    expect(notch()).toBe('0px');
  });

  it('bumps when it grows, and not when it shrinks', async () => {
    const { rerender } = await render(counted(5));
    await rerender(counted(4));
    const scaling = () =>
      badge()
        .getAnimations()
        .filter((animation) => (animation.effect as KeyframeEffect).getKeyframes().some((frame) => 'scale' in frame));
    expect(scaling()).toHaveLength(0);
    await rerender(counted(6));
    expect(scaling()).toHaveLength(1);
  });

  // The thing it sits on can be as small as an icon, which must not squash it.
  it('gets wider for longer numbers, also on something small', async () => {
    const { rerender } = await render(counted(1));
    await settled();
    const narrow = badge().offsetWidth;
    await rerender(counted(200));
    await settled();
    expect(badge().offsetWidth).toBeGreaterThan(narrow);
  });
});

describe('CountBadge with a ref', () => {
  it('still bumps', async () => {
    let held: HTMLSpanElement | null = null;
    const view = (count: number) => (
      <CountBadge
        count={count}
        ref={(node) => {
          held = node;
        }}
      />
    );
    const { rerender } = await render(view(5));
    await rerender(view(6));
    expect(held).not.toBeNull();
    expect(held!.getAnimations().some((animation) => (animation.effect as KeyframeEffect).getKeyframes().some((frame) => 'scale' in frame))).toBe(true);
  });
});
