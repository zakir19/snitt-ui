import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dialog, DialogContent, DialogTitle } from '../dialog/dialog.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import {
  Editable,
  EditableActions,
  EditableArea,
  EditableError,
  EditableInput,
  EditablePreview,
  EditableTextarea,
  EditableTrigger,
} from './editable.tsx';
import { createRef } from 'react';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const trigger = () => page.getByRole('button', { name: 'Edit name', exact: true });
const input = () => page.getByRole('textbox', { name: 'name', exact: true });
const preview = () => document.querySelector<HTMLElement>('[data-slot=editable-preview]')!;

describe('Editable', () => {
  it('edits from the pencil with the text selected, saves with Enter and returns focus', async () => {
    const onValueChange = vi.fn();
    await render(<Editable label="name" defaultValue="Jacket" onValueChange={onValueChange} />);
    await trigger().click();
    await expect.element(input()).toHaveFocus();
    await userEvent.keyboard('Coat{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('Coat');
    expect(preview().textContent).toBe('Coat');
    await expect.element(trigger()).toHaveFocus();
  });

  it('puts the old text back on Escape', async () => {
    const onValueChange = vi.fn();
    await render(<Editable label="name" defaultValue="Jacket" onValueChange={onValueChange} />);
    await trigger().click();
    await userEvent.keyboard('Coat{Escape}');
    expect(preview().textContent).toBe('Jacket');
    await expect.element(trigger()).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    await expect.element(input()).toHaveValue('Jacket');
  });

  it('does not move a glyph', async () => {
    await render(<Editable label="name" defaultValue="Jacket" />);
    const before = preview().getBoundingClientRect();
    await page.getByText('Jacket', { exact: true }).click();
    const field = document.querySelector('input')!.getBoundingClientRect();
    expect([field.x, field.y, field.width, field.height]).toEqual([before.x, before.y, before.width, before.height]);
  });

  it('keeps a long value in place in a narrow box', async () => {
    await render(
      <div style={{ width: 200 }}>
        <Editable label="name" defaultValue="Autumn catalogue for Nordlund and Co, final print version" />
      </div>,
    );
    const before = preview().getBoundingClientRect();
    // Pulled out by its padding, so nine pixels wider than the box it is in.
    expect(before.width).toBeLessThanOrEqual(209);
    expect(page.getByRole('button', { name: 'Edit name' }).element().getBoundingClientRect().top).toBeLessThan(before.bottom);
    await trigger().click();
    const field = document.querySelector('input')!;
    expect(field.getBoundingClientRect().x).toBe(before.x);
    expect(field.scrollLeft).toBe(0);
    expect(document.querySelector('[data-slot=editable]')!.scrollWidth).toBeLessThanOrEqual(200);
  });

  it('works with the save and cancel buttons', async () => {
    await render(<Editable label="name" defaultValue="Jacket" />);
    await trigger().click();
    await userEvent.keyboard('Coat');
    await page.getByRole('button', { name: 'Cancel' }).click();
    expect(preview().textContent).toBe('Jacket');
    await trigger().click();
    await userEvent.keyboard('Coat');
    await page.getByRole('button', { name: 'Save' }).click();
    expect(preview().textContent).toBe('Coat');
  });

  it.each([
    ['save', 'Coat', false],
    ['cancel', 'Jacket', false],
    ['stay', 'Jacket', true],
  ] as const)('does what blurAction %s says when focus leaves', async (blurAction, expected, stays) => {
    await render(
      <>
        <Editable label="name" defaultValue="Jacket" blurAction={blurAction} />
        <button type="button">Elsewhere</button>
      </>,
    );
    await trigger().click();
    await userEvent.keyboard('Coat');
    await page.getByRole('button', { name: 'Elsewhere' }).click();
    await expect.element(page.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    if (stays) await expect.element(input()).toHaveValue('Coat');
    else await expect.poll(() => preview().textContent).toBe(expected);
  });

  it('waits for the save, shows why it failed and keeps what was typed', async () => {
    const calls: { resolve: () => void; reject: (error: Error) => void }[] = [];
    const onSave = vi.fn(() => new Promise<void>((resolve, reject) => calls.push({ resolve, reject })));
    await render(<Editable label="name" defaultValue="Jacket" onSave={onSave} />);
    await trigger().click();
    await userEvent.keyboard('Coat{Enter}');
    await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await userEvent.keyboard('{Escape}{Enter}');
    expect(onSave).toHaveBeenCalledTimes(1);
    calls[0]!.reject(new Error('Choose a shorter name.'));
    await expect.element(page.getByText('Choose a shorter name.', { exact: true }).first()).toBeVisible();
    await expect.element(input()).toHaveValue('Coat');
    await expect.element(input()).toHaveAttribute('aria-invalid', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Enter}');
    calls[1]!.resolve();
    await expect.poll(() => preview().textContent).toBe('Coat');
    await expect.element(trigger()).toHaveFocus();
    await expect.poll(() => document.querySelector('[data-slot=editable-saved]')).not.toBeNull();
    await expect.poll(() => document.querySelector('[data-slot=editable-saved]'), { timeout: 3000 }).toBeNull();
  });

  it('checks the input’s own rules before saving', async () => {
    const onSave = vi.fn();
    await render(
      <Editable label="name" defaultValue="Jacket" onSave={onSave}>
        <EditableArea>
          <EditablePreview />
          <EditableInput required />
        </EditableArea>
        <EditableTrigger />
        <EditableActions />
        <EditableError />
      </Editable>,
    );
    await trigger().click();
    await userEvent.keyboard('{Backspace}{Enter}');
    await expect.element(input()).toHaveAttribute('aria-invalid', 'true');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('ignores Enter while text is being composed', async () => {
    const onSave = vi.fn();
    await render(<Editable label="name" defaultValue="Jacket" onSave={onSave} />);
    await trigger().click();
    await userEvent.keyboard('Coat');
    document.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
    expect(onSave).not.toHaveBeenCalled();
    await expect.element(input()).toBeVisible();
  });

  it('adds lines in a textarea and saves with Control and Enter', async () => {
    const onValueChange = vi.fn();
    await render(
      <Editable label="name" defaultValue="One" onValueChange={onValueChange}>
        <EditableArea>
          <EditablePreview />
          <EditableTextarea />
        </EditableArea>
        <EditableTrigger />
        <EditableActions />
      </Editable>,
    );
    await trigger().click();
    await userEvent.keyboard('Two{Enter}Three{Control>}{Enter}{/Control}');
    expect(onValueChange).toHaveBeenLastCalledWith('Two\nThree');
    expect(getComputedStyle(preview()).whiteSpace).toBe('pre-wrap');
  });

  it('can be opened by the parent', async () => {
    const screen = await render(<Editable label="name" defaultValue="Jacket" editing={false} />);
    await screen.rerender(<Editable label="name" defaultValue="Jacket" editing />);
    await expect.element(input()).toHaveFocus();
  });

  it('takes the field’s name and sends the saved value', async () => {
    await render(
      <form>
        <Field name="title">
          <FieldLabel>Title</FieldLabel>
          <Editable defaultValue="Jacket" />
        </Field>
      </form>,
    );
    await page.getByRole('button', { name: 'Edit Title' }).click();
    await userEvent.keyboard('Coat{Enter}');
    expect(new FormData(document.querySelector('form')!).get('title')).toBe('Coat');
  });

  it('takes Escape for itself inside a dialog', async () => {
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Product</DialogTitle>
          <Editable label="name" defaultValue="Jacket" />
        </DialogContent>
      </Dialog>,
    );
    await trigger().click();
    await userEvent.keyboard('Coat{Escape}');
    await expect.element(trigger()).toHaveFocus();
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => page.getByRole('dialog').query()).toBeNull();
  });

  it('cannot be edited when disabled or read only', async () => {
    await render(
      <>
        <Editable label="name" defaultValue="Jacket" disabled />
        <Editable label="code" defaultValue="A1" readOnly />
      </>,
    );
    await expect.element(trigger()).toBeDisabled();
    expect(page.getByRole('button', { name: 'Edit code' }).query()).toBeNull();
    await page.getByText('A1', { exact: true }).click();
    expect(page.getByRole('textbox').query()).toBeNull();
  });
});

describe('Editable in an app', () => {
  it('still gives focus back when it has a ref', async () => {
    const ref = createRef<HTMLDivElement>();
    await render(<Editable ref={ref} label="name" defaultValue="Jacket" />);
    expect(ref.current?.dataset.slot).toBe('editable');
    await trigger().click();
    await userEvent.keyboard('Coat{Enter}');
    await expect.element(trigger()).toHaveFocus();
  });

  it('goes back to the first text when the form is reset', async () => {
    await render(
      <form>
        <Editable label="name" name="title" defaultValue="Jacket" />
        <button type="reset">Reset</button>
      </form>,
    );
    await trigger().click();
    await userEvent.keyboard('Coat{Enter}');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(() => preview().textContent).toBe('Jacket');
    expect(new FormData(document.querySelector('form')!).get('title')).toBe('Jacket');
  });

  it('cannot be edited inside a disabled field', async () => {
    await render(
      <Field disabled>
        <FieldLabel>Title</FieldLabel>
        <Editable label="name" defaultValue="Jacket" />
      </Field>,
    );
    await expect.element(trigger()).toBeDisabled();
    await page.getByText('Jacket', { exact: true }).click();
    expect(page.getByRole('textbox', { name: 'name', exact: true }).query()).toBeNull();
  });
});
