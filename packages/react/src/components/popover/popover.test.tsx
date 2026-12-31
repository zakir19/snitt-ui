import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  createPopoverHandle,
  Popover,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from './popover.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { Input } from '../input/input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: { onOpenChange?: (open: boolean) => void }) {
  return (
    <Popover onOpenChange={(open) => props.onOpenChange?.(open)}>
      <PopoverTrigger>Size</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Parcel size</PopoverTitle>
        <input aria-label="Length" />
        <PopoverClose>Done</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

function Shared() {
  const [handle] = useState(() => createPopoverHandle<string>());
  return (
    <div className="flex gap-24 p-24">
      <PopoverTrigger handle={handle} payload="Maja">
        First
      </PopoverTrigger>
      <PopoverTrigger handle={handle} payload="Aksel Berg, who works in the warehouse">
        Second
      </PopoverTrigger>
      <Popover handle={handle}>
        {({ payload }) => (
          <PopoverContent className="w-auto">
            <PopoverTitle>{payload}</PopoverTitle>
          </PopoverContent>
        )}
      </Popover>
    </div>
  );
}

const trigger = page.getByRole('button', { name: 'Size' });
const dialog = page.getByRole('dialog', { name: 'Parcel size' });

describe('Popover', () => {
  it('opens as a named dialog, says so on the trigger and passes axe', async () => {
    await render(<Example />);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('works from the keyboard and gives focus back', async () => {
    await render(<Example />);
    trigger.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('textbox', { name: 'Length' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.element(dialog).toBeVisible();
  });

  it('closes from its own button and from outside', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    await trigger.click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await userEvent.click(document.body, { position: { x: 900, y: 700 } });
    await expect.element(dialog).not.toBeInTheDocument();
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false, true, false]);
  });

  it('travels between triggers with one surface that takes the new size', async () => {
    await render(<Shared />);
    await page.getByRole('button', { name: 'First' }).click();
    const popup = () => document.querySelector<HTMLElement>('[data-slot="popover-content"]')!;
    await expect.poll(() => popup()?.textContent).toContain('Maja');
    await settled();
    const first = popup();
    const before = first.getBoundingClientRect();
    await page.getByRole('button', { name: 'Second' }).click();
    await settled();
    expect(popup()).toBe(first);
    const after = first.getBoundingClientRect();
    expect(after.left + after.width / 2).toBeGreaterThan(before.left + before.width / 2);
    expect(after.width).toBeGreaterThan(before.width);
    await expect.element(page.getByRole('dialog', { name: /Aksel/ })).toBeVisible();
  });

  it('opens next to an anchor instead of the trigger', async () => {
    await render(
      <Popover>
        <PopoverAnchor style={{ marginBlockStart: 200, inlineSize: 300 }}>
          <PopoverTrigger>Size</PopoverTrigger>
        </PopoverAnchor>
        <PopoverContent align="end">
          <PopoverTitle>Parcel size</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    await trigger.click();
    await settled();
    const anchor = document.querySelector('[data-slot="popover-anchor"]')!.getBoundingClientRect();
    expect(dialog.element().getBoundingClientRect().right).toBeCloseTo(anchor.right, -1);
  });
});

describe('Popover, in an app', () => {
  it('leaves the label of a surrounding field to the field', async () => {
    await render(
      <Field>
        <FieldLabel>Colour</FieldLabel>
        <Popover defaultOpen>
          <PopoverTrigger>Pick</PopoverTrigger>
          <PopoverContent>
            <Input aria-label="Length" />
          </PopoverContent>
        </Popover>
      </Field>,
    );
    await expect.element(page.getByRole('textbox', { name: 'Length', exact: true })).toBeVisible();
    expect(page.getByRole('textbox', { name: 'Colour' }).elements()).toHaveLength(0);
  });

  it('lets Tab carry on into the page and closes behind it', async () => {
    await render(
      <>
        <Example />
        <button type="button">After</button>
      </>,
    );
    trigger.element().focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('textbox', { name: 'Length' })).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it('wraps a description that has no spaces', async () => {
    await render(
      <Popover defaultOpen>
        <PopoverTrigger>Size</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Parcel size</PopoverTitle>
          <PopoverDescription>{'Nordlund'.repeat(20)}</PopoverDescription>
        </PopoverContent>
      </Popover>,
    );
    await expect.element(dialog).toBeVisible();
    const part = document.querySelector('[data-slot="popover-description"]')!;
    expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth);
  });
});
