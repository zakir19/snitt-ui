import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import Form from './examples/form.tsx';
import { Listbox, ListboxItem } from './listbox.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const fruit = ['Apple', 'Banana', 'Cherry', 'Date'];
const option = (name: string) => page.getByRole('option', { name, exact: true });

function Example({ multiple, onValueChange }: { multiple?: boolean; onValueChange?: (value: unknown) => void }) {
  return (
    <Listbox aria-label="Fruit" multiple={multiple} onValueChange={onValueChange}>
      {fruit.map((item) => (
        <ListboxItem key={item} value={item}>
          {item}
        </ListboxItem>
      ))}
    </Listbox>
  );
}

const radius = (name: string) => {
  const style = getComputedStyle(option(name).element());
  return [Number.parseFloat(style.borderTopLeftRadius), Number.parseFloat(style.borderBottomLeftRadius)];
};

describe('Listbox', () => {
  it('is one named tab stop with rows that are walked by arrows, Home, End and letters', async () => {
    await render(<Example />);
    await expect.element(page.getByRole('listbox', { name: 'Fruit' })).toBeVisible();
    await userEvent.tab();
    await expect.element(option('Apple')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('Banana')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(option('Date')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(option('Apple')).toHaveFocus();
    await userEvent.keyboard('c');
    await expect.element(option('Cherry')).toHaveFocus();
    await userEvent.tab();
    expect(document.querySelector('[role=listbox]')!.contains(document.activeElement)).toBe(false);
  });

  it('holds one value', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    await option('Banana').click();
    await option('Cherry').click();
    await expect.element(option('Cherry')).toHaveAttribute('aria-selected', 'true');
    await expect.element(option('Banana')).toHaveAttribute('aria-selected', 'false');
    expect(onValueChange).toHaveBeenLastCalledWith('Cherry', expect.anything());
  });

  it('holds several values, from the keyboard too', async () => {
    const onValueChange = vi.fn();
    await render(<Example multiple onValueChange={onValueChange} />);
    await expect.element(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    await userEvent.tab();
    await userEvent.keyboard(' {ArrowDown}{Enter}');
    await expect.poll(() => onValueChange.mock.lastCall?.[0]).toEqual(['Apple', 'Banana']);
  });

  it('keeps the corners tight where chosen rows touch and rounds them where they end', async () => {
    await render(<Example multiple />);
    await option('Apple').click();
    await expect.poll(() => radius('Apple')[1]).toBeGreaterThan(12);
    await option('Banana').click();
    await option('Cherry').click();
    await expect.poll(() => radius('Apple')[1]).toBeCloseTo(3, 0);
    await expect.poll(() => radius('Banana')).toEqual([3, 3]);
    await expect.poll(() => radius('Cherry')[1]).toBeGreaterThan(12);
    await option('Banana').click();
    await expect.poll(() => radius('Apple')[1]).toBeGreaterThan(12);
  });

  it('sends every chosen value with the form', async () => {
    await render(<Form />);
    await option('Friday').click();
    await page.getByRole('button', { name: 'Save delivery days' }).click();
    await expect.element(page.getByText('Saved: Tuesday, Wednesday, Friday')).toBeVisible();
  });

  it('sends nothing while disabled, like a native field', async () => {
    await render(
      <form aria-label="Days">
        <Listbox aria-label="Fruit" name="fruit" defaultValue="Apple" disabled>
          <ListboxItem value="Apple">Apple</ListboxItem>
        </Listbox>
      </form>,
    );
    await expect.element(option('Apple')).toBeVisible();
    expect(new FormData(document.querySelector('form')!).getAll('fruit')).toEqual([]);
  });

  it('extends the choice with Shift and the arrows', async () => {
    const onValueChange = vi.fn();
    await render(<Example multiple onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard(' {Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    await expect.poll(() => onValueChange.mock.lastCall?.[0]).toEqual(['Apple', 'Banana', 'Cherry']);
  });

  it('does with a chosen row what its keyboard table says', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard(' ');
    await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');
  });

});
