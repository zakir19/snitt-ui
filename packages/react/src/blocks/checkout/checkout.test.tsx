import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import { findViolations, settled } from '../../../test/a11y.ts';
import Checkout from './checkout.tsx';

describeBlock('checkout', Checkout);

const button = (name: string) => page.getByRole('button', { name, exact: true });
const heading = (name: string) => page.getByRole('heading', { name: new RegExp(`^${name}`) });

async function throughTheSteps(): Promise<void> {
  await userEvent.click(button('Use my saved address'));
  await userEvent.click(button('Continue to delivery'));
  await userEvent.click(button('Continue to payment'));
  await userEvent.click(button('Review order'));
}

describe('checking out', () => {
  it('folds each step and moves focus to the next', async () => {
    await page.viewport(1280, 860);
    await render(<Checkout />);
    await userEvent.click(button('Use my saved address'));
    await userEvent.click(button('Continue to delivery'));
    await expect.element(heading('Delivery')).toHaveFocus();
    await expect.element(page.getByText('Kim Berg, Ringvägen 12', { exact: false })).toBeVisible();
    await userEvent.click(button('Change address'));
    await expect.element(heading('Address')).toHaveFocus();
    await expect.element(page.getByRole('textbox', { name: 'Full name' })).toHaveValue('Kim Berg');
  });

  it('stays on the address until it is complete', async () => {
    await render(<Checkout />);
    await userEvent.click(button('Continue to delivery'));
    await expect.element(page.getByText('Write an email address', { exact: false })).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Email' })).toHaveFocus();
  });

  it('places the order and thanks the person by name', async () => {
    await page.viewport(1280, 860);
    await render(<Checkout />);
    await throughTheSteps();
    await expect.element(page.getByRole('button', { name: /^Place order/ })).toHaveFocus();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('heading', { name: 'Thank you, Kim' }), { timeout: 4000 }).toHaveFocus();
    await expect.element(button('Change address')).not.toBeInTheDocument();
    await userEvent.click(button('Start again'));
    await expect.element(heading('Address')).toHaveFocus();
  });

  it('counts the delivery, the quantity and a code into the total', async () => {
    await page.viewport(1280, 860);
    await render(<Checkout />);
    const order = page.getByRole('complementary', { name: /Your order/ });
    await expect.element(order).toMatchTextContent('3,581');
    await userEvent.click(button('Remove Merino socks'));
    await expect.element(order).toMatchTextContent('3,223');
    await userEvent.fill(page.getByRole('textbox', { name: 'Discount code' }), 'nope');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('That code does not work', { exact: false })).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Discount code' }), 'fjall10');
    await userEvent.keyboard('{Enter}');
    await expect.element(order).toMatchTextContent('2,909');
  });

  it('says so when the basket is empty, and can put it back', async () => {
    await page.viewport(1280, 860);
    await render(<Checkout />);
    for (const name of ['Fjäll shell jacket', 'Wool base layer', 'Merino socks']) await userEvent.click(button(`Remove ${name}`));
    await expect.element(button('Put the items back')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Remove Merino socks')).toBeInTheDocument();
  });

  it('folds the order away on a phone', async () => {
    await page.viewport(375, 800);
    await render(<Checkout />);
    await expect.element(page.getByRole('heading', { name: /Your order/ })).not.toBeInTheDocument();
    await userEvent.click(page.getByRole('button', { name: /Show your order/ }));
    await expect.element(page.getByRole('heading', { name: /Your order/ })).toBeVisible();
  });
});
