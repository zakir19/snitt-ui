import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldDescription, FieldLabel } from '../field/field.tsx';
import Message from './examples/textarea.tsx';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from './input-group.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('InputGroup', () => {
  it('focuses the input when an addon is pressed', async () => {
    await render(
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Address" />
      </InputGroup>,
    );
    await page.getByText('https://').click();
    await expect.element(page.getByRole('textbox', { name: 'Address' })).toHaveFocus();
  });

  it('leaves a button’s press to the button, and keeps tab order', async () => {
    const onClick = vi.fn();
    await render(
      <InputGroup>
        <InputGroupInput aria-label="Code" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton onClick={onClick}>Apply</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );
    await userEvent.tab();
    await expect.element(page.getByRole('textbox', { name: 'Code' })).toHaveFocus();
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Apply' })).toHaveFocus();
    await page.getByRole('button', { name: 'Apply' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    await expect.element(page.getByRole('button', { name: 'Apply' })).toHaveFocus();
  });

  it('draws one ring, around the whole field', async () => {
    await render(
      <InputGroup data-testid="group">
        <InputGroupInput aria-label="Name" />
      </InputGroup>,
    );
    await userEvent.tab();
    expect(getComputedStyle(page.getByTestId('group').element()).outlineStyle).toBe('solid');
    expect(getComputedStyle(page.getByRole('textbox').element()).outlineStyle).toBe('none');
  });

  it('puts block addons on their own line', async () => {
    await render(
      <InputGroup>
        <InputGroupTextarea aria-label="Message" />
        <InputGroupAddon align="block-start">
          <InputGroupText>To Jonas</InputGroupText>
        </InputGroupAddon>
      </InputGroup>,
    );
    const top = (element: Element) => element.getBoundingClientRect().top;
    expect(top(page.getByText('To Jonas').element())).toBeLessThan(top(page.getByRole('textbox').element()));
  });

  it('takes its label from a Field and reports changes', async () => {
    const onValueChange = vi.fn();
    await render(
      <Field>
        <FieldLabel>Weight</FieldLabel>
        <InputGroup>
          <InputGroupInput onValueChange={(value) => onValueChange(value)} />
        </InputGroup>
      </Field>,
    );
    await page.getByRole('textbox', { name: 'Weight' }).fill('12');
    expect(onValueChange).toHaveBeenLastCalledWith('12');
  });

  it('focuses the input from an addon inside something focusable, such as a dialog', async () => {
    await render(
      <div tabIndex={-1}>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput aria-label="Address" />
        </InputGroup>
      </div>,
    );
    await page.getByText('https://').click();
    await expect.element(page.getByRole('textbox', { name: 'Address' })).toHaveFocus();
  });

  it('passes over a hidden input that sits before the typing area', async () => {
    await render(
      <InputGroup>
        <InputGroupAddon>
          <input type="hidden" name="currency" value="SEK" />
          <InputGroupText>SEK</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Price" />
      </InputGroup>,
    );
    await page.getByText('SEK').click();
    await expect.element(page.getByRole('textbox', { name: 'Price' })).toHaveFocus();
  });

  it('keeps its own surface when an addon holds a checkbox', async () => {
    await render(
      <>
        <InputGroup data-testid="plain">
          <InputGroupInput aria-label="Price" />
        </InputGroup>
        <InputGroup data-testid="with-box">
          <InputGroupInput aria-label="Cost" />
          <InputGroupAddon align="inline-end">
            <input type="checkbox" aria-label="With tax" />
          </InputGroupAddon>
        </InputGroup>
      </>,
    );
    const background = (id: string) => getComputedStyle(page.getByTestId(id).element()).backgroundColor;
    expect(background('with-box')).toBe(background('plain'));
  });

  it('keeps the Field label and hint when the text area has its own id', async () => {
    await render(
      <Field>
        <FieldLabel>Message</FieldLabel>
        <InputGroup>
          <InputGroupTextarea id="reply" />
        </InputGroup>
        <FieldDescription>Jonas gets it by email.</FieldDescription>
      </Field>,
    );
    const box = page.getByRole('textbox', { name: 'Message' });
    await expect.element(box).toHaveAccessibleDescription('Jonas gets it by email.');
    await expect.element(box).toHaveAttribute('id', 'reply');
    await page.getByText('Message', { exact: true }).click();
    await expect.element(box).toHaveFocus();
  });

  it('keeps focus on the send button of the message example once the text is gone', async () => {
    await render(<Message />);
    await page.getByRole('textbox').fill('Hello');
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Send reply' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('textbox')).toHaveValue('');
    await expect.element(page.getByRole('button', { name: 'Send reply' })).toHaveFocus();
  });

  it('cuts a long prefix short and leaves room to type', async () => {
    await render(
      <div style={{ width: 220 }}>
        <InputGroup data-testid="g">
          <InputGroupAddon>
            <InputGroupText>https://shop.nordlund.example/collections/</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput aria-label="Path" />
        </InputGroup>
      </div>,
    );
    const g = page.getByTestId('g').element();
    expect([g.scrollWidth <= g.clientWidth, page.getByRole('textbox').element().getBoundingClientRect().width > 40]).toEqual([true, true]);
  });
});
