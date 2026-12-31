import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Toggletip, ToggletipContent, ToggletipTrigger } from './toggletip.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const Example = () => (
  <div style={{ padding: 100 }}>
    <Toggletip>
      <ToggletipTrigger />
      <ToggletipContent>VAT is included.</ToggletipContent>
    </Toggletip>
  </div>
);

const trigger = page.getByRole('button', { name: 'More information' });
const note = page.getByRole('note');
const announced = () => document.querySelector('[data-snitt-announcer="polite"]')?.textContent ?? '';

describe('Toggletip', () => {
  it('opens on a press, says the text and keeps focus on the button', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(note).toHaveTextContent('VAT is included.');
    await expect.poll(announced).toContain('VAT is included.');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect.element(trigger).toHaveFocus();
    // Our own two parts. Base UI puts hidden focus sentinels around them that
    // pass focus straight on, which axe cannot know.
    for (const theme of ['', 'dark']) {
      document.documentElement.className = theme;
      for (const part of [trigger.element(), note.element()]) expect((await findViolations(part)).join('\n')).toBe('');
    }
    await trigger.click();
    await expect.element(note).not.toBeInTheDocument();
  });

  it('does not promise a dialog: what opens is a note', async () => {
    await render(<Example />);
    await expect.element(trigger).not.toHaveAttribute('aria-haspopup');
    await trigger.click();
    await expect.element(note).toBeVisible();
    await expect.element(trigger).not.toHaveAttribute('aria-haspopup');
  });

  it('works from the keyboard', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(note).toBeVisible();
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(note).not.toBeInTheDocument();
    await userEvent.keyboard(' ');
    await expect.element(note).toBeVisible();
  });

  it('lets Tab go on to the next control', async () => {
    await render(
      <>
        <Example />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(note).toBeVisible();
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  it('reads the text once, also when the page renders again', async () => {
    const view = await render(<Example />);
    await trigger.click();
    await expect.poll(announced).toContain('VAT is included.');
    const first = announced();
    await view.rerender(<Example />);
    await settled();
    expect(announced()).toBe(first);
  });

  it('translates the name of the button', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ toggletip: { info: 'Mer information' } }}>
        <Example />
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('button', { name: 'Mer information' })).toBeVisible();
  });
});
