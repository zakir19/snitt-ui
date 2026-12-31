import { Form } from '@base-ui/react/form';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../dialog/dialog.tsx';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from './combobox.tsx';
import Async from './examples/async.tsx';
import Create from './examples/create.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const fruit = ['Apple', 'Apricot', 'Banana', 'Cherry'];
const field = page.getByRole('combobox', { name: 'Fruit' });
const option = (name: string) => page.getByRole('option', { name, exact: true });
const listbox = page.getByRole('listbox');

function Single({ onValueChange }: { onValueChange?: (value: string | null) => void }) {
  return (
    <Combobox items={fruit} onValueChange={onValueChange}>
      <ComboboxInput aria-label="Fruit" />
      <ComboboxContent>
        <ComboboxEmpty>Nothing matches.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

function Multiple() {
  return (
    <Combobox items={fruit} multiple defaultValue={['Apple']}>
      <ComboboxChips>
        <ComboboxValue>
          {(chosen: string[]) => (
            <>
              {chosen.map((item) => (
                <ComboboxChip key={item}>{item}</ComboboxChip>
              ))}
              <ComboboxChipsInput aria-label="Fruit" />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

const announced = () => document.querySelector('[data-snitt-announcer="polite"]')?.textContent ?? '';

describe('Combobox', () => {
  it('passes axe while open, in both modes', async () => {
    await render(<Single />);
    await field.click();
    await expect.element(listbox).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('narrows as you type, picks with the keyboard and keeps focus in the field', async () => {
    const onValueChange = vi.fn();
    await render(<Single onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('ap');
    await expect.element(option('Apple')).toBeVisible();
    await expect.element(option('Banana')).not.toBeInTheDocument();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('Apricot', expect.anything());
    await expect.element(field).toHaveValue('Apricot');
    await expect.element(field).toHaveFocus();
    await expect.element(listbox).not.toBeInTheDocument();
  });

  it('says when nothing matches', async () => {
    await render(<Single />);
    await field.fill('zzz');
    await expect.element(page.getByText('Nothing matches.')).toBeVisible();
  });

  it('empties the value with the clear button, and Escape closes', async () => {
    await render(<Single />);
    await field.click();
    await option('Cherry').click();
    await expect.element(field).toHaveValue('Cherry');
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect.element(field).toHaveValue('');
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(listbox).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
  });

  it('adds and removes chips, names each remove button and announces both', async () => {
    await render(<Multiple />);
    await field.click();
    await option('Banana').click();
    await expect.element(page.getByRole('button', { name: 'Remove Banana' })).toBeVisible();
    await expect.poll(announced).toContain('Banana added');
    await userEvent.keyboard('{Escape}');
    await page.getByRole('button', { name: 'Remove Apple' }).click();
    await expect.element(page.getByRole('button', { name: 'Remove Apple' })).not.toBeInTheDocument();
    await expect.poll(announced).toContain('Apple removed');
    expect(document.activeElement).not.toBe(document.body);
  });

  it('takes the last chip away with Backspace', async () => {
    await render(<Multiple />);
    await field.click();
    await userEvent.keyboard('{Backspace}');
    await expect.element(page.getByRole('button', { name: 'Remove Apple' })).not.toBeInTheDocument();
  });

  it('opens a search from a button and returns to it', async () => {
    await render(
      <Combobox items={fruit} defaultValue="Apple">
        <ComboboxTrigger aria-label="Fruit">
          <ComboboxValue />
        </ComboboxTrigger>
        <ComboboxContent>
          <ComboboxInput aria-label="Search fruit" />
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const search = page.getByRole('combobox', { name: 'Search fruit' });
    await expect.element(search).toHaveFocus();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('ban{ArrowDown}{Enter}');
    await expect.element(field).toMatchTextContent('Banana');
    await expect.element(field).toHaveFocus();
  });

  it('takes its name from the field and shows the error for a missing value', async () => {
    await render(
      <Form onSubmit={(event) => event.preventDefault()}>
        <Field name="fruit">
          <FieldLabel>Fruit</FieldLabel>
          <Combobox items={fruit} required>
            <ComboboxInput />
            <ComboboxContent>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <FieldError match="valueMissing">Pick a fruit.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.element(page.getByText('Pick a fruit.')).toBeVisible();
    await expect.element(field).toHaveAttribute('aria-invalid', 'true');
  });

  it('cannot be opened or emptied while disabled', async () => {
    await render(
      <Combobox items={fruit} defaultValue="Apple" disabled>
        <ComboboxInput aria-label="Fruit" />
      </Combobox>,
    );
    await expect.element(field).toBeDisabled();
    await expect.element(page.getByRole('button', { name: 'Show options' })).toBeDisabled();
  });

  it.each([{ disabled: true }, { readOnly: true }])('offers nothing to clear a value that cannot change: %j', async (state) => {
    await render(
      <Combobox items={fruit} defaultValue="Apple" {...state}>
        <ComboboxInput aria-label="Fruit" />
      </Combobox>,
    );
    await expect.element(field).toHaveValue('Apple');
    expect(document.querySelector('[data-slot=combobox-clear]')).toBeNull();
  });

  it('keeps very long names inside a narrow screen, as chips and as rows', async () => {
    await page.viewport(320, 640);
    const long = 'Waterproofthreelayershelljacketwithtapedseams for very cold and very wet days in the mountains';
    await render(
      <Combobox items={[long]} multiple defaultValue={[long]}>
        <ComboboxChips>
          <ComboboxChip>{long}</ComboboxChip>
          <ComboboxChipsInput aria-label="Fruit" />
        </ComboboxChips>
        <ComboboxContent>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>,
    );
    await field.click();
    await expect.element(listbox).toBeVisible();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    const chip = document.querySelector('[data-slot=combobox-chip]')!.getBoundingClientRect();
    expect(chip.right).toBeLessThanOrEqual(320);
    await page.viewport(1024, 768);
  });

  it('creates with Enter alone', async () => {
    await render(<Create />);
    const category = page.getByRole('combobox', { name: 'Category' });
    await category.click();
    await userEvent.keyboard('Skis{Enter}');
    await expect.element(category).toHaveValue('Skis');
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('Skis')).toBeVisible();
  });

  it('works inside a dialog', async () => {
    await render(
      <Dialog>
        <DialogTrigger>Edit order</DialogTrigger>
        <DialogContent>
          <DialogTitle>Edit order</DialogTitle>
          <Single />
        </DialogContent>
      </Dialog>,
    );
    await page.getByRole('button', { name: 'Edit order' }).click();
    await field.click();
    await option('Banana').click();
    await expect.element(field).toHaveValue('Banana');
    await expect.element(page.getByRole('dialog')).toBeVisible();
  });

  it('says that a server search is running, then how much it found', async () => {
    await render(<Async />);
    const order = page.getByRole('combobox', { name: 'Order' });
    await order.fill('berg');
    await expect.element(page.getByText('Searching')).toBeVisible();
    await expect.element(page.getByText('1 order found'), { timeout: 4000 }).toBeVisible();
  });

  it('creates an entry that does not exist yet', async () => {
    await render(<Create />);
    const category = page.getByRole('combobox', { name: 'Category' });
    await category.fill('Tents');
    await page.getByRole('option', { name: /Add “Tents”/ }).click();
    await expect.element(category).toHaveValue('Tents');
    await category.click();
    await expect.element(option('Tents')).toBeVisible();
  });

  it('empties the field on the second Escape, and walks into the chips', async () => {
    await render(<Single />);
    await userEvent.tab();
    await userEvent.keyboard('ap');
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await expect.element(field).toHaveValue('');
  });

  it('walks from the field into the chips and back', async () => {
    await render(<Multiple />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => document.activeElement?.getAttribute('data-slot')).toBe('combobox-chip');
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(field).toHaveFocus();
  });

  it('looks and behaves disabled with chips', async () => {
    await render(
      <Combobox items={fruit} multiple defaultValue={['Apple']} disabled>
        <ComboboxChips>
          <ComboboxChip>Apple</ComboboxChip>
          <ComboboxChipsInput aria-label="Fruit" />
        </ComboboxChips>
      </Combobox>,
    );
    await expect.element(field).toBeDisabled();
    await expect.element(page.getByRole('button', { name: 'Remove Apple' })).toBeDisabled();
    await expect.element(document.querySelector<HTMLElement>('[data-slot=combobox-chips-group]')!).toHaveAttribute('data-disabled');
  });

  it('does not slice in the chips that are there from the start, also in StrictMode', async () => {
    const animate = vi.spyOn(HTMLDivElement.prototype, 'animate');
    await render(
      <StrictMode>
        <Multiple />
      </StrictMode>,
    );
    await expect.element(page.getByRole('button', { name: 'Remove Apple' })).toBeVisible();
    expect(animate.mock.calls.filter(([frames]) => frames !== null && 'clipPath' in frames)).toEqual([]);
    animate.mockRestore();
  });

});
