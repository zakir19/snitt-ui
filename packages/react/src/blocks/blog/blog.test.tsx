import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Blog from './blog.tsx';

describeBlock('blog', Blog);

const notes = (): number => document.querySelectorAll('[data-slot=item-row]:not([data-ghost])').length;
const first = 'How to wash a shell jacket without ruining it';

describe('the blog', () => {
  it('filters by topic and by search, and offers the way back when nothing matches', async () => {
    await render(<Blog />);
    expect(notes()).toBe(5);
    await userEvent.click(page.getByRole('radio', { name: 'Care' }));
    await expect.poll(notes).toBe(2);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search the notes' }), 'zebra');
    await expect.element(page.getByRole('heading', { name: 'No notes found' })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Show all notes' }));
    await expect.poll(notes).toBe(5);
  });

  it('opens a note with focus on its title, and goes back to the row it came from', async () => {
    await render(<Blog />);
    await userEvent.click(page.getByRole('heading', { level: 2, name: first }));
    await expect.element(page.getByRole('heading', { level: 1, name: first })).toHaveFocus();
    await expect.element(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
    await settled();
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      await settled();
      expect((await findViolations()).join('\n')).toBe('');
    }
    await userEvent.click(page.getByRole('button', { name: 'All notes' }));
    await expect.poll(() => document.activeElement?.getAttribute('href')).toBe('#wash-a-shell');
  });

  it('fits a phone with a note open', async () => {
    await page.viewport(320, 700);
    await render(<Blog />);
    await userEvent.click(page.getByRole('heading', { level: 2, name: first }));
    await settled();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    await page.viewport(1024, 768);
  });

  it('checks the address before subscribing', async () => {
    await render(<Blog />);
    await userEvent.click(page.getByRole('button', { name: 'Subscribe' }));
    await expect.element(page.getByText('Write your email address.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Email' }), 'maja@nordlund.example');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('The next note goes to maja@nordlund.example.')).toBeVisible();
  });
});
