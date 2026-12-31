import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { PasswordField, PasswordStrength } from './password-field.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const input = () => document.querySelector<HTMLInputElement>('[data-slot="password-field-input"]')!;
const toggle = () => page.getByRole('button', { name: 'Show password' });

describe('PasswordField', () => {
  it('shows and hides the password, and says which', async () => {
    const onRevealedChange = vi.fn();
    await render(
      <PasswordField aria-label="Password" defaultValue="vinter" onRevealedChange={(shown) => onRevealedChange(shown)} />,
    );
    expect(input().type).toBe('password');
    await expect.element(toggle()).toHaveAttribute('aria-pressed', 'false');
    await toggle().click();
    expect(input().type).toBe('text');
    await expect.element(toggle()).toHaveAttribute('aria-pressed', 'true');
    await toggle().click();
    expect(input().type).toBe('password');
    expect(onRevealedChange.mock.calls).toEqual([[true], [false]]);
  });

  it('leaves no copy of the input behind after the wipe', async () => {
    await render(<PasswordField aria-label="Password" defaultValue="vinter" />);
    await toggle().click();
    await toggle().click();
    await expect.poll(() => document.querySelectorAll('input').length).toBe(1);
  });

  it('keeps focus in the input when the button is clicked', async () => {
    await render(<PasswordField aria-label="Password" />);
    await userEvent.click(input());
    await userEvent.keyboard('abc');
    await toggle().click();
    expect(document.activeElement).toBe(input());
  });

  it('works from the keyboard', async () => {
    await render(<PasswordField aria-label="Password" defaultValue="vinter" />);
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(toggle()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(input().type).toBe('text');
    await userEvent.keyboard(' ');
    expect(input().type).toBe('password');
  });

  it('says when Caps Lock is on, and drops the note on blur', async () => {
    await render(<PasswordField aria-label="Password" />);
    input().focus();
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'A', modifierCapsLock: true, bubbles: true }));
    await expect.poll(() => document.querySelector('[data-slot="password-field-caps"]')?.textContent).toBe('Caps Lock');
    input().blur();
    await expect.poll(() => document.querySelector('[data-slot="password-field-caps"]')).toBeNull();
  });
});

describe('PasswordStrength', () => {
  const meter = () => page.getByRole('meter', { name: 'Password strength' });
  const filled = () => document.querySelectorAll('[data-slot="password-strength-segment"][data-filled]').length;

  it('fills as many pieces as the score and names the level', async () => {
    const screen = await render(<PasswordStrength score={0} />);
    expect(filled()).toBe(0);
    await screen.rerender(<PasswordStrength score={2} />);
    expect(filled()).toBe(2);
    await expect.element(meter()).toHaveAttribute('aria-valuetext', 'Fair');
    await screen.rerender(<PasswordStrength score={4} />);
    expect(filled()).toBe(4);
    await expect.element(meter()).toHaveAttribute('aria-valuetext', 'Strong');
  });

  it('announces the level once the typing pauses', async () => {
    const screen = await render(<PasswordStrength score={0} />);
    await screen.rerender(<PasswordStrength score={1} />);
    await screen.rerender(<PasswordStrength score={3} />);
    const region = () => document.querySelector('[data-snitt-announcer="polite"]')?.textContent;
    await expect.poll(region).toBe('Password strength: Good');
  });
});

describe('PasswordField, review', () => {
  it('hides the password again when the form is sent', async () => {
    await render(
      <form onSubmit={(event) => event.preventDefault()}>
        <PasswordField aria-label="Password" defaultValue="vinter" name="p" />
        <button type="submit">Send</button>
      </form>,
    );
    await toggle().click();
    await page.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => input().type).toBe('password');
  });
});
