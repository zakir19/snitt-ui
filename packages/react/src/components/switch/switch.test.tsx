import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Field, FieldLabel } from '../field/field.tsx';
import { Switch } from './switch.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const toggle = () => page.getByRole('switch', { name: 'Emails' });
const thumb = () => toggle().element().querySelector('[data-slot=switch-thumb]') as HTMLElement;
const place = () => {
  const track = toggle().element().getBoundingClientRect();
  const box = thumb().getBoundingClientRect();
  return { left: box.left - track.left, right: track.right - box.right, width: box.width };
};

describe('Switch', () => {
  it('flips from the switch, its label, Space and Enter', async () => {
    const onCheckedChange = vi.fn();
    await render(
      <Field orientation="inline">
        <Switch onCheckedChange={(checked) => onCheckedChange(checked)} />
        <FieldLabel>Emails</FieldLabel>
      </Field>,
    );
    await toggle().click();
    await expect.element(toggle()).toBeChecked();
    await page.getByText('Emails').click();
    await expect.element(toggle()).not.toBeChecked();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Enter}');
    expect(onCheckedChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  it('is small and at the start when off, large and at the end when on, mirrored right to left', async () => {
    await render(<Switch aria-label="Emails" />);
    await settled();
    expect(place()).toEqual({ left: 6, right: 22, width: 12 });
    await toggle().click();
    await settled();
    expect(place()).toEqual({ left: 19, right: 3, width: 18 });
    document.documentElement.dir = 'rtl';
    await settled();
    expect(place()).toEqual({ left: 3, right: 19, width: 18 });
  });

  it('keeps focus and ignores presses while pending', async () => {
    const onCheckedChange = vi.fn();
    const { rerender } = await render(<Switch aria-label="Emails" checked onCheckedChange={onCheckedChange} />);
    await userEvent.tab();
    await rerender(<Switch aria-label="Emails" checked pending onCheckedChange={onCheckedChange} />);
    await expect.element(toggle()).toHaveFocus();
    await expect.element(toggle()).toHaveAttribute('aria-busy', 'true');
    await userEvent.keyboard(' ');
    await toggle().click();
    expect(onCheckedChange).not.toHaveBeenCalled();
    await expect
      .poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent)
      .toContain('Saving');
  });

  it('goes back to how it began when the form is reset', async () => {
    await render(
      <form>
        <Switch aria-label="Emails" name="emails" />
      </form>,
    );
    await toggle().click();
    document.querySelector('form')?.reset();
    await expect.element(toggle()).not.toBeChecked();
  });

  it('submits with a form and respects disabled', async () => {
    await render(
      <form>
        <Switch aria-label="Emails" name="emails" defaultChecked />
        <Switch aria-label="Off" disabled />
      </form>,
    );
    expect(new FormData(document.querySelector('form') as HTMLFormElement).get('emails')).toBe('on');
    await expect.element(page.getByRole('switch', { name: 'Off' })).toHaveAttribute('aria-disabled', 'true');
  });
});

it('says Saving when saving starts, not because it was drawn that way', async () => {
  const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';
  const screen = await render(<Switch aria-label="Other" />);
  document.querySelector('[data-snitt-announcer=polite]')?.replaceChildren();
  expect(said()).toBe('');
  await screen.rerender(<Switch key="new" aria-label="Emails" pending />);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(said()).toBe('');
  await screen.rerender(<Switch key="new" aria-label="Emails" />);
  await screen.rerender(<Switch key="new" aria-label="Emails" pending />);
  await expect.poll(said).toContain('Saving');
});
