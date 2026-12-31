import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Schedule from './schedule.tsx';

describeBlock('schedule', Schedule);

const booked = (): number =>
  new Set([...document.querySelectorAll<HTMLElement>('[data-slot="event-calendar"] [data-event-id]')].map((node) => node.dataset.eventId)).size;

describe('workshop bookings', () => {
  it('takes a person off the week, and puts them back', async () => {
    await page.viewport(1280, 860);
    await render(<Schedule />);
    await expect.poll(booked).toBe(13);
    await userEvent.click(page.getByRole('checkbox', { name: /Aksel Berg/ }));
    await expect.poll(booked).toBe(10);
    await userEvent.click(page.getByRole('checkbox', { name: /Aksel Berg/ }));
    await expect.poll(booked).toBe(13);
  });

  it('books a repair at a free time, and asks for what is missing', async () => {
    await page.viewport(1280, 860);
    await render(<Schedule />);
    await userEvent.click(page.getByRole('button', { name: 'Book a repair' }));
    await expect.element(page.getByRole('dialog', { name: 'Book a repair' })).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.click(page.getByRole('button', { name: 'Book repair' }));
    await expect.element(page.getByText('Say what needs doing.')).toBeVisible();
    await userEvent.fill(page.getByRole('textbox', { name: 'Repair' }), 'Hem repair');
    await userEvent.fill(page.getByRole('textbox', { name: 'Item' }), 'Norr down parka');
    await userEvent.fill(page.getByRole('textbox', { name: 'Customer' }), 'Eva Nord');
    await userEvent.click(page.getByRole('button', { name: 'Book repair' }));
    await expect.element(page.getByText('Pick a start time.')).toBeVisible();
    // Aksel has the backpack until noon, and the morning is over.
    await expect.element(page.getByRole('radio', { name: /11\s*AM\s*, not free/ })).toBeDisabled();
    await userEvent.click(page.getByRole('radio', { name: /^1\s*PM$/ }));
    await userEvent.click(page.getByRole('button', { name: 'Book repair' }));
    await expect.poll(booked).toBe(14);
  });

  it('opens a booking and cancels it, with a way back', async () => {
    await page.viewport(1280, 860);
    await render(<Schedule />);
    await userEvent.click(page.getByRole('button', { name: /^Down refill/ }));
    await expect.element(page.getByRole('dialog', { name: 'Down refill' })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: 'Cancel booking' }));
    await expect.poll(booked).toBe(12);
    await userEvent.click(page.getByRole('button', { name: 'Undo' }));
    await expect.poll(booked).toBe(13);
  });

  it('changes the time of a booking without clashing with itself', async () => {
    await page.viewport(1280, 860);
    await render(<Schedule />);
    await userEvent.click(page.getByRole('button', { name: /^Down refill/ }));
    await userEvent.click(page.getByRole('button', { name: 'Change booking' }));
    await expect.element(page.getByRole('radio', { name: /^2\s*PM$/ })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(page.getByRole('radio', { name: '1 hour' }));
    await userEvent.click(page.getByRole('radio', { name: /^3\s*PM$/ }));
    await userEvent.click(page.getByRole('button', { name: 'Save booking' }));
    await expect.element(page.getByText('Booking changed')).toBeVisible();
    expect(booked()).toBe(13);
  });

  it('opens the form at the time chosen on the calendar', async () => {
    await page.viewport(1280, 860);
    await render(<Schedule />);
    const friday = document.querySelector<HTMLElement>('[data-slot="event-calendar-day-number"][aria-label^="Fri 12"]')!;
    friday.focus();
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await expect.element(page.getByRole('dialog', { name: 'Book a repair' })).toBeVisible();
    await expect.element(page.getByRole('radio', { name: /^8\s*AM$/ })).toHaveAttribute('aria-checked', 'true');
  });
});
