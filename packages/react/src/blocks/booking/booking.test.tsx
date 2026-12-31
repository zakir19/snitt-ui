import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeBlock } from '../../../test/blocks.tsx';
import Booking from './booking.tsx';

describeBlock('booking', Booking);

const button = (name: string) => page.getByRole('button', { name, exact: true });
const time = (name: string) => page.getByRole('radio', { name, exact: true });
const thursday = () => page.getByRole('button', { name: /Thursday, June 11, 2026/ });

async function fillIn(): Promise<void> {
  await userEvent.fill(page.getByRole('textbox', { name: 'Your name' }), 'Maja Lindqvist');
  await userEvent.fill(page.getByRole('textbox', { name: 'Email' }), 'maja@nordlund.example');
}

describe('booking a visit', () => {
  it('adds up the visit, books it and moves focus to the answer', async () => {
    await render(<Booking />);
    await userEvent.click(page.getByRole('radio', { name: 'Jacket fitting' }));
    await userEvent.click(thursday());
    await userEvent.click(time('10:00'));
    await expect.element(page.getByText('10:00 to 10:30')).toBeVisible();
    await fillIn();
    await userEvent.click(button('Book visit'));
    await expect.element(page.getByRole('heading', { name: 'Booked' })).toHaveFocus();
    await userEvent.click(button('Cancel visit'));
    await expect.element(page.getByRole('radio', { name: 'Jacket fitting' })).toHaveFocus();
  });

  it('says what is still to choose and goes there', async () => {
    await render(<Booking />);
    await fillIn();
    await userEvent.click(button('Book visit'));
    await expect.element(page.getByRole('alert').filter({ hasText: 'Choose what you need first.' })).toBeVisible();
    await expect.element(page.getByRole('radio', { name: 'Jacket fitting' })).toHaveFocus();
  });

  it('shows the times only when there is a day to show them for', async () => {
    await render(<Booking />);
    await expect.element(page.getByText('Choose a day to see the free times.')).toBeVisible();
    await userEvent.click(thursday());
    await expect.element(page.getByRole('radiogroup', { name: 'Morning times' })).toBeVisible();
  });
});

describe('changing your mind', () => {
  it('says what is missing together with the empty fields', async () => {
    await render(<Booking />);
    await userEvent.click(button('Book visit'));
    await expect.element(page.getByText('Write your email address.')).toBeVisible();
    await expect.element(page.getByText('Choose what you need first.')).toBeVisible();
  });

  it('moves a booked visit to another time', async () => {
    await render(<Booking />);
    await userEvent.click(page.getByRole('radio', { name: 'Jacket fitting' }));
    await userEvent.click(thursday());
    await userEvent.click(time('10:00'));
    await fillIn();
    await userEvent.click(button('Book visit'));
    await expect.element(page.getByRole('heading', { name: 'Booked' })).toBeVisible();
    await userEvent.click(time('13:00'));
    await expect.element(page.getByText('13:00 to 13:30')).toBeVisible();
    await userEvent.click(button('Move visit'));
    await expect.element(page.getByRole('heading', { name: 'Booked' })).toHaveFocus();
  });
});
