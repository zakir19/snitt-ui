import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { Checkbox, CheckboxGroup } from './checkbox.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const box = (name: string) => page.getByRole('checkbox', { name, exact: true });
const mark = (name: string) => box(name).element().querySelector('path') as SVGPathElement;

function Orders() {
  return (
    <CheckboxGroup aria-label="Orders" allValues={['a', 'b']} defaultValue={[]}>
      <Field orientation="inline">
        <Checkbox parent />
        <FieldLabel>All</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox value="a" />
        <FieldLabel>A</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox value="b" />
        <FieldLabel>B</FieldLabel>
      </Field>
    </CheckboxGroup>
  );
}

describe('Checkbox', () => {
  it('ticks from the box, the label and the space key', async () => {
    const onCheckedChange = vi.fn();
    await render(
      <Field orientation="inline">
        <Checkbox onCheckedChange={(checked) => onCheckedChange(checked)} />
        <FieldLabel>News</FieldLabel>
      </Field>,
    );
    await box('News').click();
    await expect.element(box('News')).toBeChecked();
    await page.getByText('News').click();
    await expect.element(box('News')).not.toBeChecked();
    await userEvent.keyboard(' ');
    await expect.element(box('News')).toBeChecked();
    expect(onCheckedChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it('submits its value with the form', async () => {
    await render(
      <form>
        <Checkbox aria-label="News" name="news" defaultChecked />
      </form>,
    );
    expect(new FormData(document.querySelector('form') as HTMLFormElement).get('news')).toBe('on');
  });

  it('goes back to how it began when the form is reset', async () => {
    await render(
      <form>
        <Checkbox aria-label="News" name="news" />
        <CheckboxGroup aria-label="By" defaultValue={['email']}>
          <Checkbox aria-label="Email" name="by" value="email" />
          <Checkbox aria-label="Text" name="by" value="sms" />
        </CheckboxGroup>
      </form>,
    );
    await box('News').click();
    await box('Text').click();
    document.querySelector('form')?.reset();
    await expect.element(box('News')).not.toBeChecked();
    await expect.element(box('Text')).not.toBeChecked();
    await expect.element(box('Email')).toBeChecked();
  });

  it('turns the dash into the tick, and only bends between the two', async () => {
    await render(<Orders />);
    expect(mark('All').dataset.bends).toBeUndefined();
    await box('A').click();
    await expect.element(box('All')).toHaveAttribute('aria-checked', 'mixed');
    expect(mark('All').dataset.shape).toBe('dash');
    expect(mark('All').dataset.bends).toBeUndefined();
    await box('B').click();
    await expect.element(box('All')).toBeChecked();
    expect(mark('All').dataset.shape).toBe('tick');
    expect(mark('All').dataset.bends).toBe('');
    // Clearing keeps the shape while it fades.
    await box('All').click();
    await expect.element(box('A')).not.toBeChecked();
    expect(mark('All').dataset.shape).toBe('tick');
  });

  it('ticks and clears every box from the parent', async () => {
    await render(<Orders />);
    await box('All').click();
    await expect.element(box('A')).toBeChecked();
    await expect.element(box('B')).toBeChecked();
    await box('All').click();
    await expect.element(box('B')).not.toBeChecked();
  });

  it('does not change when disabled or read only', async () => {
    await render(
      <>
        <Checkbox aria-label="Locked" readOnly />
        <Checkbox aria-label="Off" disabled />
      </>,
    );
    await box('Locked').click();
    await expect.element(box('Locked')).not.toBeChecked();
    await expect.element(box('Off')).toHaveAttribute('aria-disabled', 'true');
  });
});

it('submits the form on Enter, as the keyboard table says', async () => {
  const onSubmit = vi.fn();
  await render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Checkbox aria-label="News" />
      <button type="submit">Save</button>
    </form>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(onSubmit).toHaveBeenCalledOnce();
  await expect.element(box('News')).not.toBeChecked();
});

it('does not give under the finger when it cannot change', async () => {
  await render(
    <>
      <Checkbox aria-label="Locked" readOnly />
      <Checkbox aria-label="Off" disabled />
    </>,
  );
  for (const name of ['Locked', 'Off']) {
    const press = box(name).click({ force: true, delay: 600 }).then(() => undefined);
    await expect.poll(() => box(name).element().matches(':active')).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(getComputedStyle(box(name).element()).scale).toBe('none');
    await press;
  }
});
