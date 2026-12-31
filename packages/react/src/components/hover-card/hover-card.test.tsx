import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import Sides from './examples/sides.tsx';
import { createHoverCardHandle, HoverCard, HoverCardContent, HoverCardTrigger } from './hover-card.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const Example = () => (
  <div style={{ padding: 100 }}>
    <HoverCard>
      <HoverCardTrigger href="#maja" delay={10} closeDelay={10}>
        Maja
      </HoverCardTrigger>
      <HoverCardContent>Store manager</HoverCardContent>
    </HoverCard>
  </div>
);

function Shared() {
  const [handle] = useState(() => createHoverCardHandle<string>());
  return (
    <div style={{ display: 'flex', gap: 200, padding: 150 }}>
      <HoverCardTrigger handle={handle} payload="Jacket" href="#a" delay={10}>
        First
      </HoverCardTrigger>
      <HoverCardTrigger handle={handle} payload="Socks, two pairs in merino wool" href="#b" delay={10}>
        Second
      </HoverCardTrigger>
      <HoverCard handle={handle}>
        {({ payload }) => <HoverCardContent className="w-auto">{payload}</HoverCardContent>}
      </HoverCard>
    </div>
  );
}

const link = page.getByRole('link', { name: 'Maja' });
const card = () => document.querySelector<HTMLElement>('[data-slot="hover-card-content"]');

describe('HoverCard', () => {
  it('shows on focus, passes axe and hides on Escape', async () => {
    await render(<Example />);
    await userEvent.tab();
    await expect.poll(card).not.toBeNull();
    await expect.element(link).toHaveFocus();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.poll(card).toBeNull();
  });

  it('shows on hover, lets the pointer in and leaves afterwards', async () => {
    await render(<Example />);
    await link.hover();
    await expect.poll(card).not.toBeNull();
    await settled();
    await userEvent.hover(card()!);
    await settled();
    expect(card()).not.toBeNull();
    await userEvent.hover(document.body, { position: { x: 800, y: 600 } });
    await expect.poll(card).toBeNull();
  });

  it('moves one card between links and takes the new size', async () => {
    await render(<Shared />);
    await page.getByRole('link', { name: 'First' }).hover();
    await expect.poll(() => card()?.textContent).toBe('Jacket');
    await settled();
    const element = card()!;
    const before = element.getBoundingClientRect();
    await page.getByRole('link', { name: 'Second' }).hover();
    await expect.poll(() => card()?.textContent).toContain('Socks');
    await settled();
    expect(card()).toBe(element);
    expect(element.getBoundingClientRect().left).toBeGreaterThan(before.left);
  });

  it('keeps the link a link in the sides example', async () => {
    await render(<Sides />);
    await expect.element(page.getByRole('link', { name: 'Invoice 1042' })).toHaveAttribute('href', '#invoice');
  });

  it('comes from the side of its link right to left', async () => {
    document.documentElement.dir = 'rtl';
    try {
      await render(
        <LocaleProvider locale="ar">
          <div style={{ padding: 100, textAlign: 'center' }}>
            <HoverCard>
              <HoverCardTrigger href="#maja" delay={10}>
                Maja
              </HoverCardTrigger>
              <HoverCardContent side="inline-start" className="w-40">
                Store manager
              </HoverCardContent>
            </HoverCard>
          </div>
        </LocaleProvider>,
      );
      await link.hover();
      await expect.poll(card).not.toBeNull();
      await settled();
      // Right to left the card is to the right of its link, so it starts nearer to it: further left.
      const popup = card()!;
      expect(popup.getBoundingClientRect().left).toBeGreaterThan(link.element().getBoundingClientRect().left);
      popup.style.transition = 'none';
      popup.setAttribute('data-starting-style', '');
      expect(getComputedStyle(popup).translate).toMatch(/^-/);
    } finally {
      document.documentElement.dir = '';
    }
  });
});
