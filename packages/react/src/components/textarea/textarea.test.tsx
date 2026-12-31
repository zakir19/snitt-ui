import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldDescription, FieldLabel } from '../field/field.tsx';
import { Input } from '../input/input.tsx';
import { Textarea } from './textarea.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const box = () => page.getByRole('textbox');
const height = () => box().element().getBoundingClientRect().height;
const counter = () => document.querySelector<HTMLElement>('[data-slot=textarea-counter]');
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

describe('Textarea', () => {
  it('takes its label and hint from the Field', async () => {
    await render(
      <Field>
        <FieldLabel>Note</FieldLabel>
        <Textarea counter maxLength={50} />
        <FieldDescription>Seen by the driver.</FieldDescription>
      </Field>,
    );
    await expect.element(page.getByRole('textbox', { name: 'Note' })).toBeInTheDocument();
    await expect.element(box()).toHaveAccessibleDescription('Up to 50 characters Seen by the driver.');
  });

  it('grows from minRows to maxRows, then scrolls', async () => {
    await render(<Textarea aria-label="Note" minRows={2} maxRows={4} />);
    const two = height();
    await box().fill('1\n2\n3');
    expect(height()).toBeGreaterThan(two);
    await box().fill('1\n2\n3\n4');
    const four = height();
    await box().fill('1\n2\n3\n4\n5\n6\n7');
    expect(height()).toBe(four);
    expect(box().element().scrollHeight).toBeGreaterThan(box().element().clientHeight);
    await box().fill('');
    expect(height()).toBe(two);
  });

  it('is as tall as an Input when it has one row', async () => {
    await render(
      <>
        <Textarea aria-label="Note" minRows={1} />
        <Input aria-label="Name" />
      </>,
    );
    expect(page.getByRole('textbox', { name: 'Note' }).element().getBoundingClientRect().height).toBe(
      page.getByRole('textbox', { name: 'Name' }).element().getBoundingClientRect().height,
    );
  });

  it('counts, changes tone near the end and says what is left once', async () => {
    await render(<Textarea aria-label="Note" counter maxLength={30} />);
    await box().fill('a'.repeat(10));
    expect(counter()?.textContent).toBe('10 / 30');
    expect(counter()?.dataset.tone).toBe('calm');
    await box().fill('a'.repeat(24));
    expect(counter()?.dataset.tone).toBe('near');
    await expect.poll(said).toContain('6 characters left');
    await box().click();
    await userEvent.keyboard('b');
    expect(said()).not.toContain('5 characters left');
    await box().fill('a'.repeat(30));
    expect(counter()?.dataset.tone).toBe('full');
    await expect.poll(said).toContain('Character limit reached');
  });

  it('says one character left in the singular', async () => {
    await render(<Textarea aria-label="Note" counter maxLength={30} />);
    await box().fill('a'.repeat(29));
    await expect.poll(said).toContain('1 character left');
  });

  it('works controlled, and follows a form reset when uncontrolled', async () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    await render(
      <form>
        <Textarea aria-label="Note" counter maxLength={40} name="note" defaultValue="hi" onValueChange={onValueChange} onChange={onChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    expect(counter()?.textContent).toBe('2 / 40');
    await box().fill('hello');
    expect(onValueChange).toHaveBeenLastCalledWith('hello');
    expect(onChange).toHaveBeenCalled();
    expect(counter()?.textContent).toBe('5 / 40');
    expect(new FormData(document.querySelector('form') as HTMLFormElement).get('note')).toBe('hello');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => counter()?.textContent).toBe('2 / 40');
  });

  it('hands its element to a ref', async () => {
    const ref = { current: null as HTMLTextAreaElement | null };
    await render(<Textarea aria-label="Note" ref={ref} />);
    expect(ref.current?.tagName).toBe('TEXTAREA');
  });

  it('calls a ref once, not again on every key', async () => {
    const ref = vi.fn();
    await render(<Textarea aria-label="Note" ref={ref} />);
    await box().click();
    await userEvent.keyboard('abc');
    expect(ref).toHaveBeenCalledOnce();
  });
});
