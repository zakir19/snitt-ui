import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../dialog/dialog.tsx';
import { Field, FieldDescription, FieldLabel } from '../field/field.tsx';
import { applyEdit, MentionInput, parseMentions, serializeMentions, type MentionItem, type MentionInputProps } from './mention-input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const people: MentionItem[] = [
  { id: 'maja', label: 'Maja Lindqvist' },
  { id: 'aksel', label: 'Aksel Berg' },
  { id: 'noor', label: 'Noor Haddad', disabled: true },
  { id: 'jonas', label: 'Jonas Ek' },
];
const triggers = [{ trigger: '@', label: 'People', items: people }];

const box = () => page.getByRole('textbox');
const area = () => box().element() as HTMLTextAreaElement;
const option = (name: string) => page.getByRole('option', { name });
const rows = () => document.querySelectorAll('[role=option]');
const tinted = () => [...document.querySelectorAll('[data-slot=mention-input-mention]')].map((node) => node.textContent);
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

async function setup(props: Partial<MentionInputProps> = {}) {
  const onValueChange = vi.fn();
  await render(<MentionInput aria-label="Note" triggers={triggers} onValueChange={onValueChange} {...props} />);
  const last = (): string => onValueChange.mock.lastCall?.[0] ?? '';
  return { last, onValueChange };
}

describe('mention text', () => {
  it('reads and writes markers, also around brackets', () => {
    const value = 'Hi @[Maja \\] L](a\\)1) and #[1042](o)';
    const parts = parseMentions(value);
    expect(parts.text).toBe('Hi @Maja ] L and #1042');
    expect(parts.mentions.map(({ id, label }) => [id, label])).toEqual([['a)1', 'Maja ] L'], ['o', '1042']]);
    expect(serializeMentions(parts)).toBe(value);
  });

  it('takes a mention as a whole when an edit cuts into it, and moves the ones after', () => {
    const before = parseMentions('a @[Maja](m) b @[Jonas](j)');
    expect(serializeMentions(applyEdit(before, 'a @Maj b @Jonas', 6))).toBe('a  b @[Jonas](j)');
    expect(serializeMentions(applyEdit(before, 'aa @Maja b @Jonas', 1))).toBe('aa @[Maja](m) b @[Jonas](j)');
  });
});

describe('MentionInput', () => {
  it('opens at a word start, filters, and picks with Enter', async () => {
    const { last } = await setup();
    await box().click();
    await userEvent.keyboard('mail a@b');
    expect(rows()).toHaveLength(0);
    await userEvent.keyboard(' @jo');
    await expect.element(option('Jonas Ek')).toHaveAttribute('aria-selected', 'true');
    expect(box().element().getAttribute('aria-activedescendant')).toBe(option('Jonas Ek').element().id);
    await expect.poll(said).toContain('1 result');
    await userEvent.keyboard('{Enter}');
    expect(area().value).toBe('mail a@b @Jonas Ek ');
    expect(last()).toBe('mail a@b @[Jonas Ek](jonas) ');
    expect(tinted()).toEqual(['@Jonas Ek']);
    expect(rows()).toHaveLength(0);
    expect(document.activeElement).toBe(area());
  });

  it('moves with the arrows over disabled rows, picks with Tab and with a click', async () => {
    const { last } = await setup();
    await box().click();
    await userEvent.keyboard('@');
    await expect.element(option('Maja Lindqvist')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.element(option('Jonas Ek')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowUp}{Tab}');
    expect(last()).toBe('@[Aksel Berg](aksel) ');
    await userEvent.keyboard('@');
    await option('Maja Lindqvist').click();
    expect(last()).toBe('@[Aksel Berg](aksel) @[Maja Lindqvist](maja) ');
    expect(document.activeElement).toBe(area());
  });

  it('closes on Escape without closing the dialog around it', async () => {
    await render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Note</DialogTitle>
          <MentionInput aria-label="Note" triggers={triggers} />
        </DialogContent>
      </Dialog>,
    );
    await page.getByRole('button', { name: 'Open' }).click();
    await box().click();
    await userEvent.keyboard('@ma');
    await expect.element(option('Maja Lindqvist')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(rows()).toHaveLength(0);
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('j');
    expect(rows()).toHaveLength(0);
    await userEvent.keyboard(' @');
    await option('Jonas Ek').click();
    expect(area().value).toBe('@maj @Jonas Ek ');
  });

  it('treats a mention as one piece', async () => {
    const { last } = await setup({ defaultValue: 'to @[Jonas Ek](jonas) now' });
    await box().click();
    area().setSelectionRange(12, 12);
    await userEvent.keyboard('{ArrowLeft}');
    expect(area().selectionStart).toBe(3);
    await userEvent.keyboard('{ArrowRight}');
    expect(area().selectionStart).toBe(12);
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect([area().selectionStart, area().selectionEnd]).toEqual([3, 12]);
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect([area().selectionStart, area().selectionEnd]).toEqual([12, 12]);
    area().setSelectionRange(5, 5);
    area().dispatchEvent(new KeyboardEvent('keyup', { key: 'Home', bubbles: true }));
    await expect.poll(() => area().selectionStart).toBe(3);
    area().setSelectionRange(12, 12);
    await userEvent.keyboard('{Backspace}');
    expect(area().value).toBe('to  now');
    expect(last()).toBe('to  now');
    expect(tinted()).toEqual([]);
    await userEvent.keyboard('{Control>}z{/Control}');
    await expect.poll(last).toBe('to @[Jonas Ek](jonas) now');
    area().setSelectionRange(3, 3);
    await userEvent.keyboard('{Delete}');
    expect(last()).toBe('to  now');
  });

  it('removes the whole mention when a word delete cuts into it', async () => {
    const { last } = await setup({ defaultValue: '@[Jonas Ek](jonas)' });
    await box().click();
    area().setSelectionRange(9, 9);
    await userEvent.keyboard('{Control>}{Backspace}{/Control}');
    expect(area().value).toBe('');
    expect(last()).toBe('');
  });

  it('leaves Enter and Escape to an input method', async () => {
    await setup();
    await box().click();
    await userEvent.keyboard('@ma');
    for (const key of ['Enter', 'Escape']) {
      area().dispatchEvent(new KeyboardEvent('keydown', { key, keyCode: 229, bubbles: true, cancelable: true }));
    }
    expect(area().value).toBe('@ma');
    expect(rows()).toHaveLength(1);
  });

  it('lets Enter through when nothing matches, and says so', async () => {
    await setup();
    await box().click();
    await userEvent.keyboard('@zz');
    await expect.element(page.getByRole('paragraph')).toBeVisible();
    await userEvent.keyboard('{Enter}');
    expect(area().value).toBe('@zz\n');
  });

  it('runs commands only at the start', async () => {
    const onSelect = vi.fn(() => 'Thanks for waiting. ');
    await setup({ triggers: [{ trigger: '/', atStart: true, items: [{ id: 'wait', label: 'wait' }], onSelect }] });
    await box().click();
    await userEvent.keyboard('/w{Enter}');
    expect(area().value).toBe('Thanks for waiting. ');
    expect(tinted()).toEqual([]);
    await userEvent.keyboard('/w');
    expect(rows()).toHaveLength(0);
  });

  it('fetches, stops the old request and survives a failure', async () => {
    const signals: AbortSignal[] = [];
    const items = vi.fn(
      (query: string, signal: AbortSignal) =>
        new Promise<MentionItem[]>((resolve, reject) => {
          signals.push(signal);
          setTimeout(() => (query === 'x' ? reject(new Error('down')) : resolve([{ id: query, label: `Result ${query}` }])), 30);
        }),
    );
    await setup({ triggers: [{ trigger: '@', items }] });
    await box().click();
    await userEvent.keyboard('@ab');
    await expect.element(option('Result ab')).toBeVisible();
    expect(signals[0]?.aborted).toBe(true);
    await userEvent.keyboard(' @x');
    await expect.element(page.getByRole('paragraph')).toBeVisible();
  });

  it('shows at most `limit` rows of a long list', async () => {
    const many = Array.from({ length: 1000 }, (_, index) => ({ id: `${index}`, label: `Product ${index}` }));
    await setup({ triggers: [{ trigger: '#', items: many }] });
    await box().click();
    await userEvent.keyboard('#');
    await expect.poll(() => rows().length).toBe(50);
  });

  it('sends the marked text with a form, resets, and takes its Field', async () => {
    await render(
      <form>
        <Field>
          <FieldLabel>Note</FieldLabel>
          <MentionInput name="note" defaultValue="@[Aksel Berg](aksel)" triggers={triggers} />
          <FieldDescription>Type @ for people.</FieldDescription>
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    const data = () => [...new FormData(document.querySelector('form')!).entries()];
    await expect.element(page.getByRole('textbox', { name: 'Note' })).toHaveAccessibleDescription('Type @ for people.');
    expect(data()).toEqual([['note', '@[Aksel Berg](aksel)']]);
    await box().fill('gone');
    expect(data()).toEqual([['note', 'gone']]);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => area().value).toBe('@Aksel Berg');
  });

  it('follows a controlled value and does not open when read only', async () => {
    const screen = await render(<MentionInput aria-label="Note" triggers={triggers} value="one" />);
    await box().click();
    await userEvent.keyboard('x');
    expect(area().value).toBe('one');
    await screen.rerender(<MentionInput aria-label="Note" triggers={triggers} value="@[Jonas Ek](jonas)" />);
    expect(area().value).toBe('@Jonas Ek');
    await screen.rerender(<MentionInput aria-label="Note" triggers={triggers} value="@" readOnly />);
    await box().click();
    expect(rows()).toHaveLength(0);
  });

  it('keeps the tint under its word when the text wraps and scrolls', async () => {
    await setup({ defaultValue: `${'line\n'.repeat(12)}@[Jonas Ek](jonas)`, maxRows: 4 });
    area().scrollTop = area().scrollHeight;
    const mirror = document.querySelector<HTMLElement>('[data-slot=mention-input-highlights]')!;
    await expect.poll(() => mirror.scrollTop).toBe(area().scrollTop);
    expect(mirror.clientWidth).toBe(area().clientWidth);
    const tint = document.querySelector('[data-slot=mention-input-mention]')!.getBoundingClientRect();
    const bounds = area().getBoundingClientRect();
    expect(tint.bottom).toBeLessThanOrEqual(bounds.bottom + 1);
    expect(tint.top).toBeGreaterThan(bounds.top);
  });

  it('has no violations with the list open', async () => {
    await setup();
    await box().click();
    await userEvent.keyboard('@');
    await expect.element(option('Maja Lindqvist')).toBeVisible();
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      // Base UI's focus guards are hidden on purpose. They only pass focus on.
      for (const guard of document.querySelectorAll('[data-base-ui-focus-guard]')) guard.setAttribute('tabindex', '-1');
      expect((await findViolations()).join('\n')).toBe('');
      expect(area().closest('[aria-hidden=true], [inert]')).toBeNull();
    }
  });
});
