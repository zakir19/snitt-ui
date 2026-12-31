import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { ModelPicker, type Model } from './model-picker.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const models: Model[] = [
  { id: 'a', name: 'Alder', provider: 'North', abilities: ['Vision'] },
  { id: 'b', name: 'Birch', provider: 'North' },
  { id: 'c', name: 'Cedar', provider: 'South', disabled: true },
  { id: 'd', name: 'Downy', provider: 'South', efforts: [] },
];
const efforts = ['low', 'medium', 'high'];

const trigger = () => page.getByRole('combobox', { name: 'Model', exact: true });
const option = (name: string) => page.getByRole('option', { name: new RegExp(`^${name}`) });
const names = () => [...document.querySelectorAll('[role=option]')].map((row) => row.textContent?.match(/Alder|Birch|Cedar|Downy/)?.[0]);

describe('ModelPicker', () => {
  it('groups by provider, chooses, and lists recent ones first the next time', async () => {
    const onValueChange = vi.fn();
    const onRecentChange = vi.fn();
    await render(<ModelPicker models={models} onValueChange={onValueChange} onRecentChange={onRecentChange} />);
    await expect.element(trigger()).toMatchTextContent('Choose a model');
    await trigger().click();
    await expect.element(page.getByRole('group', { name: 'North' })).toBeInTheDocument();
    await option('Birch').click();
    expect(onValueChange).toHaveBeenCalledWith('b', models[1]);
    expect(onRecentChange).toHaveBeenCalledWith(['b']);
    await expect.element(trigger()).toMatchTextContent('Birch');
    await trigger().click();
    await expect.element(page.getByRole('group', { name: 'Recent' })).toBeInTheDocument();
    expect(names()).toEqual(['Birch', 'Alder', 'Cedar', 'Downy']);
    await expect.element(option('Cedar')).toHaveAttribute('aria-disabled', 'true');
  });

  it('searches names, providers and abilities, and says when nothing matches', async () => {
    await render(<ModelPicker models={models} />);
    await trigger().click();
    const search = page.getByRole('combobox', { name: 'Search models' });
    await search.fill('vision north');
    await expect.poll(names).toEqual(['Alder']);
    await search.fill('zzz');
    await expect.element(page.getByText('No model matches.')).toBeVisible();
  });

  it('works from the keyboard, effort included', async () => {
    const onEffortChange = vi.fn();
    await render(<ModelPicker models={models} efforts={efforts} defaultValue="a" onEffortChange={onEffortChange} />);
    await expect.element(trigger()).toMatchTextContent('medium');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('combobox', { name: 'Search models' })).toHaveFocus();
    await userEvent.tab();
    await expect.element(page.getByRole('radio', { name: 'medium', exact: true })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onEffortChange).toHaveBeenCalledExactlyOnceWith('high');
    await expect.element(trigger()).toMatchTextContent('high');
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger()).toHaveFocus();
    await expect.element(trigger()).toMatchTextContent('Alder');
  });

  it('hides effort for a model without levels', async () => {
    await render(<ModelPicker models={models} efforts={efforts} value="d" />);
    expect(document.querySelector('[data-slot=model-picker-effort]')).toBeNull();
    await trigger().click();
    await expect.element(page.getByRole('radiogroup', { name: 'Effort' })).not.toBeInTheDocument();
  });

  it('keeps a controlled value until the parent changes it', async () => {
    await render(<ModelPicker models={models} value="a" maxRecent={0} />);
    await trigger().click();
    await option('Birch').click();
    await expect.element(trigger()).toMatchTextContent('Alder');
  });

  it('sends the id with a form, and copes with no models', async () => {
    const screen = await render(
      <form>
        <ModelPicker models={models} name="model" defaultValue="b" />
      </form>,
    );
    expect(new FormData(document.querySelector('form')!).get('model')).toBe('b');
    await screen.rerender(<ModelPicker models={[]} />);
    await trigger().click();
    await expect.element(page.getByText('No models to choose from.')).toBeVisible();
  });

  it('is clean while open, in both modes', async () => {
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      const screen = await render(<ModelPicker models={models} efforts={efforts} defaultValue="a" />);
      await trigger().click();
      await expect.element(option('Alder')).toBeVisible();
      expect(await findViolations()).toEqual([]);
      await screen.unmount();
    }
  });
});
