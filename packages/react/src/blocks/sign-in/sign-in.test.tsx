import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import SignIn from './sign-in.tsx';

describeBlock('sign-in', SignIn);

describe('signing in', () => {
  it('asks for the password after the address, and puts the cursor there', async () => {
    await render(<SignIn />);
    await userEvent.fill(page.getByRole('textbox', { name: 'Work email' }), 'maja@nordlund.example');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByLabelText('Password', { exact: true })).toHaveFocus();
  });

  it('does not go on with half an address', async () => {
    await render(<SignIn />);
    await userEvent.fill(page.getByRole('textbox', { name: 'Work email' }), 'maja');
    await userEvent.click(page.getByRole('button', { name: 'Continue' }));
    await expect.element(page.getByText('Add the part after @', { exact: false })).toBeVisible();
  });

  it('says what to do about a wrong password', async () => {
    await render(<SignIn />);
    await userEvent.fill(page.getByRole('textbox', { name: 'Work email' }), 'maja@nordlund.example');
    await userEvent.keyboard('{Enter}');
    await userEvent.fill(page.getByLabelText('Password', { exact: true }), 'short');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('That password does not match', { exact: false })).toBeVisible();
    await expect.element(page.getByLabelText('Password', { exact: true })).toHaveFocus();
  });
});
