import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { Cascader, type CascaderNode } from './cascader.tsx';
import { createRef } from 'react';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items: CascaderNode[] = [
  {
    value: 'se',
    label: 'Sweden',
    children: [
      { value: 'ab', label: 'Stockholm', children: [{ value: 'solna', label: 'Solna' }] },
      { value: 'umea', label: 'Umeå' },
    ],
  },
  { value: 'no', label: 'Norway', children: [{ value: 'oslo', label: 'Oslo' }] },
];

const trigger = () => page.getByRole('combobox', { name: 'Where' });
const option = (name: string) => page.getByRole('option', { name: new RegExp(`^${name}`) });

describe('Cascader', () => {
  it('picks a leaf through the columns and shows the path', async () => {
    const onValueChange = vi.fn();
    await render(<Cascader aria-label="Where" items={items} onValueChange={onValueChange} name="city" />);
    await trigger().click();
    await option('Sweden').click();
    await option('Stockholm').click();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
    await option('Solna').click();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['se', 'ab', 'solna'], expect.any(Array));
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
    await expect.element(trigger()).toMatchTextContent('Solna');
    expect(document.querySelector<HTMLInputElement>('input[name="city"]')?.value).toBe('solna');
  });

  it('works with the keyboard and gives focus back', async () => {
    const onValueChange = vi.fn();
    await render(<Cascader aria-label="Where" items={items} onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('Sweden')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(option('Stockholm')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
    await expect.element(option('Sweden')).toHaveFocus();
    await userEvent.keyboard('n');
    await expect.element(option('Norway')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('Oslo')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['no', 'oslo'], expect.any(Array));
    await expect.element(trigger()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('Oslo')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger()).toHaveFocus();
  });

  it('takes any level when asked, controlled', async () => {
    const onValueChange = vi.fn();
    await render(<Cascader aria-label="Where" items={items} value={['se']} selectable="any" onValueChange={onValueChange} />);
    await expect.element(trigger()).toMatchTextContent('Sweden');
    await trigger().click();
    await option('Norway').click();
    expect(onValueChange).toHaveBeenLastCalledWith(['no'], expect.any(Array));
    await expect.element(option('Oslo')).toBeVisible();
    await expect.element(trigger()).toMatchTextContent('Sweden');
  });

  it('searches whole paths', async () => {
    const onValueChange = vi.fn();
    await render(<Cascader aria-label="Where" items={items} searchable onValueChange={onValueChange} />);
    await trigger().click();
    const search = page.getByRole('searchbox', { name: 'Search' });
    await expect.element(search).toHaveFocus();
    await search.fill('swe sol');
    await expect.element(page.getByRole('option')).toMatchTextContent('Solna');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['se', 'ab', 'solna'], expect.any(Array));
    await trigger().click();
    await page.getByRole('searchbox', { name: 'Search' }).fill('zzz');
    await expect.element(page.getByText('No matches').first()).toBeVisible();
  });

  it('loads a level once, can try again, and names a chosen path it had to fetch', async () => {
    let tries = 0;
    const loadChildren = vi.fn(async () => {
      tries += 1;
      if (tries === 1) throw new Error('offline');
      return [{ value: 'oslo', label: 'Oslo' }];
    });
    const lazy = [{ value: 'no', label: 'Norway', hasChildren: true }];
    await render(<Cascader aria-label="Where" items={lazy} loadChildren={loadChildren} />);
    await trigger().click();
    await option('Norway').click();
    await page.getByRole('button', { name: 'Could not load. Try again' }).click();
    await option('Oslo').click();
    expect(loadChildren).toHaveBeenCalledTimes(2);
    await render(<Cascader aria-label="Second" items={lazy} loadChildren={loadChildren} defaultValue={['no', 'oslo']} />);
    await expect.element(page.getByRole('combobox', { name: 'Second' })).toMatchTextContent('Oslo');
  });

  it('is named by its field and can be disabled', async () => {
    await render(
      <Field>
        <FieldLabel>Where</FieldLabel>
        <Cascader items={items} disabled />
      </Field>,
    );
    await expect.element(trigger()).toBeDisabled();
    await expect.element(trigger()).toMatchTextContent('Choose');
  });

  it('shows one level at a time on a phone', async () => {
    await page.viewport(375, 700);
    await render(<Cascader aria-label="Where" items={items} selectable="any" />);
    await trigger().click();
    await option('Sweden').click();
    await expect.element(page.getByRole('heading', { name: 'Sweden' })).toBeVisible();
    await expect.element(page.getByRole('listbox')).toHaveAccessibleName('Sweden');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect.element(option('Sweden')).toHaveFocus();
    await option('Norway').click();
    await page.getByRole('button', { name: 'Choose Norway' }).click();
    await expect.element(trigger()).toMatchTextContent('Norway');
    await page.viewport(1024, 768);
  });
});

describe('Cascader in an app', () => {
  const lazy = [{ value: 'no', label: 'Norway', hasChildren: true }];
  const slow = async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return [{ value: 'oslo', label: 'Oslo' }];
  };

  it('hands its button to a ref', async () => {
    const ref = createRef<HTMLButtonElement>();
    await render(<Cascader aria-label="Where" items={items} ref={ref} />);
    expect(ref.current).toBe(trigger().element());
  });

  it('goes back to the first choice when the form is reset', async () => {
    await render(
      <form>
        <Cascader aria-label="Where" items={items} name="city" defaultValue={['se', 'umea']} />
        <button type="reset">Reset</button>
      </form>,
    );
    await trigger().click();
    await option('Norway').click();
    await option('Oslo').click();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.element(trigger()).toMatchTextContent('Umeå');
  });

  it('takes its field’s name and sends nothing while the field is disabled', async () => {
    const view = (disabled: boolean) => (
      <form>
        <Field name="city" disabled={disabled}>
          <FieldLabel>Where</FieldLabel>
          <Cascader items={items} defaultValue={['se', 'umea']} />
        </Field>
      </form>
    );
    const screen = await render(view(false));
    const form = document.querySelector('form')!;
    expect(new FormData(form).getAll('city')).toEqual(['umea']);
    await screen.rerender(view(true));
    await expect.poll(() => new FormData(form).getAll('city')).toEqual([]);
  });

  it('shows the chosen path when the parent opens it', async () => {
    const screen = await render(<Cascader aria-label="Where" items={items} defaultValue={['se', 'ab', 'solna']} open={false} />);
    await screen.rerender(<Cascader aria-label="Where" items={items} defaultValue={['se', 'ab', 'solna']} open />);
    await expect.element(option('Solna')).toBeVisible();
  });

  it('moves on into a level that had to be fetched', async () => {
    await render(<Cascader aria-label="Where" items={lazy} loadChildren={slow} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('Norway')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(option('Oslo')).toHaveFocus();
  });

  it('keeps focus on a phone while a level is fetched', async () => {
    await page.viewport(375, 700);
    await render(<Cascader aria-label="Where" items={lazy} loadChildren={slow} />);
    await trigger().click();
    await option('Norway').click();
    await expect.element(option('Oslo')).toHaveFocus();
    await page.viewport(1024, 768);
  });

  it('says that a level is loading', async () => {
    await render(<Cascader aria-label="Where" items={lazy} loadChildren={slow} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option('Norway')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent?.trim()).toBe('Loading');
    await expect.element(option('Oslo')).toHaveFocus();
  });
});
