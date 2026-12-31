import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import ItemFiles from './examples/files.tsx';
import { Item, ItemContent, ItemGroup, ItemTitle } from './item.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const rows = () => [...document.querySelectorAll<HTMLElement>('[data-slot=item-row]:not([data-ghost])')];
const group = (names: string[]) => (
  <ItemGroup aria-label="Files">
    {names.map((name) => (
      <Item key={name} render={<a href={`#${name}`} />}>
        <ItemContent>
          <ItemTitle>{name}</ItemTitle>
        </ItemContent>
      </Item>
    ))}
  </ItemGroup>
);

describe('Item', () => {
  it('is a list of links', async () => {
    await render(group(['One', 'Two']));
    await expect.element(page.getByRole('list', { name: 'Files' })).toBeInTheDocument();
    expect(page.getByRole('listitem').elements()).toHaveLength(2);
    await userEvent.tab();
    await expect.element(page.getByRole('link', { name: 'One' })).toHaveFocus();
    await userEvent.tab();
    await expect.element(page.getByRole('link', { name: 'Two' })).toHaveFocus();
  });

  it('cuts the block, and the row you point at comes loose', async () => {
    await render(
      <>
        {group(['One', 'Two', 'Three'])}
        <p style={{ marginBlockStart: 80 }}>Elsewhere</p>
      </>,
    );
    // The pointer may still be resting where the last test left it.
    await page.getByText('Elsewhere').hover();
    const corners = (row: HTMLElement) => {
      const style = getComputedStyle(row.firstElementChild!);
      return [style.borderTopLeftRadius, style.borderBottomLeftRadius];
    };
    await expect.poll(() => corners(rows()[0]!)).toEqual(['14px', '3px']);
    await expect.poll(() => corners(rows()[1]!)).toEqual(['3px', '3px']);
    await page.getByRole('link', { name: 'Two' }).hover();
    await expect.poll(() => corners(rows()[1]!)).toEqual(['20px', '20px']);
    // The rows beside it round off where they face it.
    await expect.poll(() => corners(rows()[0]!)).toEqual(['14px', '10px']);
    await expect.poll(() => corners(rows()[2]!)).toEqual(['10px', '14px']);
  });

  it('can be a button that does not submit', async () => {
    const onClick = vi.fn();
    await render(<Item render={<button onClick={onClick} />}>Print</Item>);
    const button = page.getByRole('button', { name: 'Print' });
    await expect.element(button).toHaveAttribute('type', 'button');
    await button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('keeps focus in the list when the focused row goes', async () => {
    const files = (names: string[]) => (
      <ItemGroup aria-label="Files">
        {names.map((name) => (
          <Item key={name}>
            <button type="button">Remove {name}</button>
          </Item>
        ))}
      </ItemGroup>
    );
    const { rerender } = await render(files(['One', 'Two', 'Three']));
    await userEvent.tab();
    await userEvent.tab();
    await rerender(files(['One', 'Three']));
    await expect.element(page.getByRole('button', { name: 'Remove Three' })).toHaveFocus();
    await rerender(files([]));
    await expect.element(page.getByRole('list', { name: 'Files' })).toHaveFocus();
  });

  it('lets removed rows leave as copies', async () => {
    const { rerender } = await render(group(['One', 'Two']));
    await rerender(group(['Two']));
    await expect.poll(() => document.querySelectorAll('[data-ghost]').length).toBe(0);
    expect(rows()).toHaveLength(1);
  });
});

describe('Item states', () => {
  const rest = () => page.getByText('Elsewhere').hover();
  const elsewhere = <p style={{ marginBlockStart: 80 }}>Elsewhere</p>;

  it('does not come loose when it is disabled', async () => {
    await render(
      <>
        <ItemGroup aria-label="Actions">
          <Item render={<button type="button" disabled />}>Print</Item>
          <Item>Other</Item>
        </ItemGroup>
        {elsewhere}
      </>,
    );
    await rest();
    const button = page.getByRole('button', { name: 'Print' }).element() as HTMLElement;
    const look = () => {
      const style = getComputedStyle(button);
      return [style.backgroundColor, style.borderBottomLeftRadius];
    };
    await settled();
    const before = look();
    await page.getByRole('button', { name: 'Print' }).hover({ force: true });
    await settled();
    expect(look()).toEqual(before);
  });

  it('answers a press inside a group, also without a pointer that hovers', async () => {
    await render(
      <>
        <ItemGroup aria-label="Actions">
          <Item render={<button type="button" />}>Print</Item>
        </ItemGroup>
        {elsewhere}
      </>,
    );
    await rest();
    await userEvent.tab();
    const button = page.getByRole('button', { name: 'Print' }).element() as HTMLElement;
    await settled();
    const before = getComputedStyle(button).backgroundColor;
    await userEvent.keyboard('[Space>]');
    await settled();
    const pressed = getComputedStyle(button).backgroundColor;
    await userEvent.keyboard('[/Space]');
    expect(pressed).not.toBe(before);
  });

  it('gives under a press with a transition, on its own', async () => {
    await render(<Item render={<button type="button" />}>Print</Item>);
    const button = page.getByRole('button', { name: 'Print' }).element();
    expect(getComputedStyle(button).transitionProperty).toContain('scale');
  });

  it('passes over a disabled control when the focused row goes', async () => {
    const files = (names: string[]) => (
      <ItemGroup aria-label="Files">
        {names.map((name) => (
          <Item key={name}>
            <button type="button" disabled={name === 'Three'}>
              Lock {name}
            </button>
            <button type="button">Remove {name}</button>
          </Item>
        ))}
      </ItemGroup>
    );
    const { rerender } = await render(files(['One', 'Two', 'Three']));
    for (let step = 0; step < 4; step++) await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Remove Two' })).toHaveFocus();
    await rerender(files(['One', 'Three']));
    await expect.element(page.getByRole('button', { name: 'Remove Three' })).toHaveFocus();
  });

  it('keeps focus on the page in the example that adds files back', async () => {
    await render(<ItemFiles />);
    await page.getByRole('button', { name: 'Remove Packing list.pdf' }).click();
    const again = page.getByRole('button', { name: 'Attach them again' });
    await again.click();
    await expect.element(again).toHaveFocus();
  });
});
