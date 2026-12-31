import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import ErrorPages from './error-pages.tsx';

describeBlock('error-pages', ErrorPages);

const title = (name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const choose = (name: string) => userEvent.click(page.getByRole('radio', { name, exact: true }));
const action = (name: string) => page.getByRole('button', { name, exact: true });

describe('the error pages', () => {
  it('keeps the way out a link when the page is not found', async () => {
    await render(<ErrorPages />);
    await expect.element(title('This page is not here')).toBeVisible();
    await userEvent.click(page.getByRole('link', { name: 'Go to the shop', exact: true }));
    await expect.element(page.getByText('This is where the shop would open.')).toBeVisible();
  });

  it('says when a try fails, and offers the shop once back online', async () => {
    await render(<ErrorPages />);
    await choose('Offline');
    await userEvent.click(action('Try again'));
    await expect.element(page.getByText('Still no connection.', { exact: false })).toBeVisible();
    await userEvent.click(action('Try again'));
    await expect.element(title('You are back online')).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Go to the shop', exact: true })).toBeVisible();
  });

  it('puts one piece back for every look, until the shop is open', async () => {
    await render(<ErrorPages />);
    await choose('Closed');
    for (let look = 0; look < 4; look++) {
      await userEvent.click(action('Check again'));
      await expect.poll(() => document.querySelector('button[aria-busy]')).toBeNull();
    }
    await expect.element(title('The shop is open')).toBeVisible();
  });

  it('sends one request for access and keeps focus on the button', async () => {
    await render(<ErrorPages />);
    await choose('Access');
    await userEvent.click(action('Ask Maja for access'));
    await expect.element(action('Request sent')).toHaveFocus();
    await expect.element(action('Request sent')).toHaveAttribute('aria-disabled', 'true');
  });

  it.each(['Offline', 'Access', 'Closed'])('has no violations on the %s page', async (name) => {
    await render(<ErrorPages />);
    await choose(name);
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      await settled();
      expect((await findViolations()).join('\n')).toBe('');
    }
  });
});
