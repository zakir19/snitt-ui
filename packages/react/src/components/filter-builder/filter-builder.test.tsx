import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations } from '../../../test/a11y.ts';
import { FilterBuilder, type FilterBuilderProps, type FilterField, type FilterGroup } from './filter-builder.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const fields: FilterField[] = [
  { id: 'name', label: 'Name', type: 'text' },
  { id: 'total', label: 'Total', type: 'number' },
  { id: 'day', label: 'Day', type: 'date' },
  { id: 'status', label: 'Status', type: 'options', options: [{ value: 'paid', label: 'Paid' }] },
];

const two: FilterGroup = {
  id: 'root',
  join: 'and',
  rules: [
    { id: 'a', field: 'name', operator: 'contains', value: 'Berg' },
    { id: 'b', field: 'total', operator: 'gt', value: 100 },
  ],
};

function Builder(props: Partial<FilterBuilderProps>) {
  return <FilterBuilder fields={fields} {...props} />;
}

const button = (name: string) => page.getByRole('button', { name, exact: true });
const condition = (number: number) => page.getByRole('group', { name: `Condition ${number}`, exact: true });
const select = (number: number, name: string) => condition(number).getByRole('combobox', { name });
const last = (spy: ReturnType<typeof vi.fn>) => spy.mock.lastCall?.[0] as FilterGroup;

describe('FilterBuilder', () => {
  it('adds a condition and moves focus to its field', async () => {
    const onValueChange = vi.fn();
    await render(<Builder onValueChange={onValueChange} />);
    await expect.element(page.getByText('No filters. Everything is shown.')).toBeVisible();
    await button('Add condition').click();
    await expect.element(select(1, 'Field')).toHaveFocus();
    expect(last(onValueChange).rules).toMatchObject([{ field: 'name', operator: 'contains', value: null }]);
    await userEvent.type(condition(1).getByRole('textbox', { name: 'Value' }), 'Ek');
    expect(last(onValueChange).rules).toMatchObject([{ value: 'Ek' }]);
  });

  it('changes the operators and the editor with the field', async () => {
    const onValueChange = vi.fn();
    await render(<Builder defaultValue={two} onValueChange={onValueChange} />);
    await select(1, 'Field').click();
    await page.getByRole('option', { name: 'Status' }).click();
    expect(last(onValueChange).rules[0]).toMatchObject({ field: 'status', operator: 'anyOf', value: [] });
    await expect.element(select(1, 'Value')).toBeVisible();
    await select(2, 'Operator').click();
    await page.getByRole('option', { name: 'is between' }).click();
    expect(last(onValueChange).rules[1]).toMatchObject({ operator: 'between', value: [100, null] });
    await expect.element(condition(2).getByRole('textbox', { name: 'To' })).toBeVisible();
    await select(2, 'Operator').click();
    await page.getByRole('option', { name: 'is empty' }).click();
    expect(last(onValueChange).rules[1]).toEqual({ id: 'b', field: 'total', operator: 'empty' });
    await expect.element(condition(2).getByRole('textbox')).not.toBeInTheDocument();
  });

  it('keeps focus nearby when conditions are removed, by keyboard too', async () => {
    await render(<Builder defaultValue={two} />);
    condition(1).getByRole('button', { name: 'Remove condition' }).element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(select(1, 'Field')).toHaveFocus();
    await condition(1).getByRole('button', { name: 'Remove condition' }).click();
    await expect.element(button('Add condition')).toHaveFocus();
    await expect.element(page.getByText('No filters. Everything is shown.')).toBeVisible();
  });

  it('switches and and or for the whole group', async () => {
    const onValueChange = vi.fn();
    await render(<Builder defaultValue={two} onValueChange={onValueChange} />);
    await button('and').click();
    expect(last(onValueChange).join).toBe('or');
    await expect.element(button('or')).toBeVisible();
  });

  it('nests one level, and a group goes with its last condition', async () => {
    const onValueChange = vi.fn();
    await render(<Builder defaultValue={two} onValueChange={onValueChange} />);
    await button('Add group').click();
    const group = page.getByRole('group', { name: 'Group of conditions' });
    await expect.element(group).toBeVisible();
    expect(group.getByRole('button', { name: 'Add group' }).elements()).toHaveLength(0);
    await group.getByRole('button', { name: 'Remove condition' }).click();
    await expect.poll(() => last(onValueChange).rules).toHaveLength(2);
    await expect.element(button('Add condition')).toHaveFocus();
  });

  it('follows a controlled value, and clears it', async () => {
    const onValueChange = vi.fn();
    const screen = await render(<Builder value={two} onValueChange={onValueChange} />);
    await button('Clear all').click();
    expect(last(onValueChange).rules).toEqual([]);
    await expect.element(condition(2)).toBeVisible();
    await screen.rerender(<Builder value={{ ...two, rules: [] }} />);
    await expect.element(page.getByText('No filters. Everything is shown.')).toBeVisible();
  });

  it('can be locked', async () => {
    await render(<Builder defaultValue={two} disabled />);
    await expect.element(button('Add condition')).toBeDisabled();
    await expect.element(select(1, 'Field')).toBeDisabled();
    await expect.element(condition(1).getByRole('textbox')).toBeDisabled();
  });

  it('stays clean with a list open and on a narrow screen', async () => {
    await page.viewport(320, 700);
    await render(<Builder defaultValue={{ ...two, rules: [...two.rules, { id: 'c', field: 'day', operator: 'between', value: ['2026-06-01', null] }] }} />);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    await select(1, 'Operator').click();
    await expect.element(page.getByRole('listbox')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await page.viewport(1024, 768);
  });
});
