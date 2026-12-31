import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { TagsInput } from './tags-input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const field = () => page.getByRole('textbox', { name: 'Tags', exact: true });
const tags = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slot=tags-input-tag]:not([data-ghost])')].map((tag) => tag.dataset.value);
const label = (name: string) => page.getByRole('button', { name, exact: true });

describe('TagsInput', () => {
  it('adds with Enter and with a comma, and empties the field', async () => {
    const onValueChange = vi.fn();
    await render(<TagsInput aria-label="Tags" onValueChange={onValueChange} />);
    await field().fill('wool');
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('down,');
    expect(tags()).toEqual(['wool', 'down']);
    expect(onValueChange).toHaveBeenLastCalledWith(['wool', 'down']);
    await expect.element(field()).toHaveValue('');
  });

  it('names one added tag and counts several', async () => {
    await render(<TagsInput aria-label="Tags" />);
    const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent;
    await field().fill('wool');
    await userEvent.keyboard('{Enter}');
    await expect.poll(said).toContain('wool added');
    const data = new DataTransfer();
    data.setData('text', 'down, linen');
    field().element().dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    await expect.poll(said).toContain('2 added');
  });

  it('refuses a duplicate whatever its case', async () => {
    await render(<TagsInput aria-label="Tags" defaultValue={['Wool']} />);
    await field().fill('wool');
    await userEvent.keyboard('{Enter}');
    expect(tags()).toEqual(['Wool']);
    await expect
      .poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent)
      .toContain('Wool is already added');
  });

  it('splits pasted text', async () => {
    await render(<TagsInput aria-label="Tags" />);
    await field().click();
    const data = new DataTransfer();
    data.setData('text', 'wool, down\nlinen');
    field().element().dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    await expect.poll(tags).toEqual(['wool', 'down', 'linen']);
  });

  it('selects the last tag on Backspace, removes it on the next and keeps focus', async () => {
    await render(<TagsInput aria-label="Tags" defaultValue={['wool', 'down']} />);
    await field().click();
    await userEvent.keyboard('{Backspace}');
    await expect.element(label('down')).toHaveFocus();
    expect(tags()).toEqual(['wool', 'down']);
    await userEvent.keyboard('{Backspace}');
    await expect.element(field()).toHaveFocus();
    expect(tags()).toEqual(['wool']);
  });

  it('moves between tags with the arrows and removes with Delete', async () => {
    await render(<TagsInput aria-label="Tags" defaultValue={['wool', 'down', 'linen']} />);
    await field().click();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect.element(label('down')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(label('wool')).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect.element(label('down')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.element(field()).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{Escape}');
    await expect.element(field()).toHaveFocus();
  });

  it('edits a tag with Enter, and Escape leaves it as it was', async () => {
    await render(<TagsInput aria-label="Tags" defaultValue={['wool']} />);
    await field().click();
    await userEvent.keyboard('{ArrowLeft}{Enter}');
    const editor = page.getByRole('textbox', { name: 'Edit wool' });
    await editor.fill('merino');
    await userEvent.keyboard('{Enter}');
    expect(tags()).toEqual(['merino']);
    await expect.element(label('merino')).toHaveFocus();
    await userEvent.keyboard('{F2}');
    await page.getByRole('textbox', { name: 'Edit merino' }).fill('x');
    await userEvent.keyboard('{Escape}');
    expect(tags()).toEqual(['merino']);
  });

  it('lets the neighbours glide after an edit changes a width', async () => {
    await render(<TagsInput aria-label="Tags" defaultValue={['wool', 'linen']} />);
    await field().click();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{Enter}');
    await page.getByRole('textbox', { name: 'Edit wool' }).fill('recycled merino wool');
    const next = label('linen').element().parentElement!;
    const from = next.getBoundingClientRect().left;
    const animate = vi.spyOn(next, 'animate');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => animate.mock.calls.length).toBeGreaterThan(0);
    // It starts where it stood while the word was being typed.
    const [x] = String((animate.mock.calls[0]![0] as { translate: string[] }).translate[0]).split(' ').map(parseFloat);
    expect(Math.abs(next.offsetLeft + next.offsetParent!.getBoundingClientRect().left + next.offsetParent!.clientLeft + x! - from)).toBeLessThan(2);
  });

  it('copes with the same word twice in its value', async () => {
    const error = vi.spyOn(console, 'error');
    await render(<TagsInput aria-label="Tags" name="t" defaultValue={['wool', 'wool']} />);
    await page.getByRole('button', { name: 'Remove wool' }).first().click();
    expect(tags()).toEqual(['wool']);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('removes with its cross and puts focus in the field', async () => {
    await render(<TagsInput aria-label="Tags" defaultValue={['wool', 'down']} />);
    await page.getByRole('button', { name: 'Remove wool' }).click();
    expect(tags()).toEqual(['down']);
    await expect.element(field()).toHaveFocus();
  });

  it('stops at the limit', async () => {
    await render(<TagsInput aria-label="Tags" max={2} defaultValue={['wool']} />);
    await field().fill('down,linen,');
    expect(tags()).toEqual(['wool', 'down']);
    await expect.element(field()).toHaveAttribute('readonly');
    await expect.element(page.getByText('2 of 2')).toBeVisible();
  });

  it('keeps a refused word and says how to fix it', async () => {
    await render(<TagsInput aria-label="Tags" validate={(tag) => (tag.length > 2 ? null : 'Use three letters or more.')} />);
    await field().fill('ab');
    await userEvent.keyboard('{Enter}');
    expect(tags()).toEqual([]);
    await expect.element(field()).toHaveValue('ab');
    await expect.element(field()).toHaveAttribute('aria-invalid', 'true');
    await expect
      .poll(() => document.querySelector('[data-slot=tags-input-error]')?.textContent)
      .toBe('Use three letters or more.');
  });

  it('adds what is left when focus moves away', async () => {
    await render(
      <>
        <TagsInput aria-label="Tags" />
        <button type="button">Elsewhere</button>
      </>,
    );
    await field().fill('wool');
    await page.getByRole('button', { name: 'Elsewhere' }).click();
    await expect.poll(tags).toEqual(['wool']);
  });

  it('puts every tag in the form under the field’s name, and resets', async () => {
    let data: FormData | undefined;
    await render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          data = new FormData(event.currentTarget);
        }}
      >
        <Field name="tags">
          <FieldLabel>Tags</FieldLabel>
          <TagsInput defaultValue={['wool']} />
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </form>,
    );
    await field().fill('down');
    await userEvent.keyboard('{Enter}');
    await page.getByRole('button', { name: 'Save' }).click();
    expect(data?.getAll('tags')).toEqual(['wool', 'down']);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(tags).toEqual(['wool']);
  });

  it('works controlled', async () => {
    function Example() {
      const [value, setValue] = useState(['wool']);
      return (
        <>
          <TagsInput aria-label="Tags" value={value} onValueChange={setValue} />
          <output>{value.join('|')}</output>
        </>
      );
    }
    await render(<Example />);
    await field().fill('down,');
    await expect.element(page.getByRole('status')).toHaveTextContent('wool|down');
  });

  it('adds a suggestion picked with the keyboard, and still takes new words', async () => {
    await render(<TagsInput aria-label="Tags" suggestions={['Linen', 'Leather']} />);
    const input = page.getByRole('combobox', { name: 'Tags' });
    await input.fill('lin');
    await expect.element(page.getByRole('option', { name: 'Linen' })).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(tags).toEqual(['Linen']);
    await input.fill('hemp');
    await userEvent.keyboard('{Enter}');
    await expect.poll(tags).toEqual(['Linen', 'hemp']);
  });

  it('has nothing to remove when read-only', async () => {
    await render(<TagsInput aria-label="Tags" readOnly defaultValue={['wool']} />);
    expect(page.getByRole('button', { name: 'Remove wool' }).query()).toBeNull();
    await field().click();
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(tags()).toEqual(['wool']);
  });
});

describe('TagsInput for email addresses', () => {
  const address = () => page.getByRole('textbox', { name: 'Tags', exact: true });

  it('reaches the tags from the empty field', async () => {
    await render(<TagsInput aria-label="Tags" type="email" defaultValue={['maja@nordlund.example']} />);
    await address().click();
    await userEvent.keyboard('{Backspace}');
    await expect.element(label('maja@nordlund.example')).toHaveFocus();
  });

  it('adds on a space when a space splits them', async () => {
    await render(<TagsInput aria-label="Tags" type="email" delimiters={[',', ' ']} />);
    await address().click();
    await userEvent.keyboard('a@b.example c@d.example ');
    await expect.poll(tags).toEqual(['a@b.example', 'c@d.example']);
  });

  it('sends its tags to a form it is tied to by id', async () => {
    await render(
      <>
        <form id="order" />
        <TagsInput aria-label="Tags" name="tags" form="order" defaultValue={['wool']} />
      </>,
    );
    expect(new FormData(document.querySelector('form')!).getAll('tags')).toEqual(['wool']);
  });
});

it('cuts a long Latin tag at its end on a right to left page', async () => {
  await render(
    <div dir="rtl" style={{ width: 160 }}>
      <TagsInput aria-label="Tags" defaultValue={['Autumn and winter layering']} />
    </div>,
  );
  const word = label('Autumn and winter layering').element().firstElementChild!;
  expect(getComputedStyle(word).direction).toBe('ltr');
  expect(word.scrollWidth).toBeGreaterThan(word.clientWidth);
});
