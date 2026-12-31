import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { Tag, TagGroup, type TagGroupProps } from './tag-group.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Removable({ names = ['Red', 'Green', 'Blue'], ...props }: TagGroupProps & { names?: string[] }) {
  const [tags, setTags] = useState(names);
  return (
    <>
      <TagGroup aria-label="Colours" onRemove={(value) => setTags(tags.filter((tag) => tag !== value))} {...props}>
        {tags.map((tag) => (
          <Tag key={tag} value={tag}>
            {tag}
          </Tag>
        ))}
      </TagGroup>
      <button type="button">After</button>
    </>
  );
}

const button = (name: string) => page.getByRole('button', { name, exact: true });
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent;

describe('TagGroup', () => {
  it('is one tab stop with arrows, Home and End', async () => {
    await render(<Removable />);
    await userEvent.tab();
    await expect.element(button('Remove Red')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(button('Remove Green')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(button('Remove Blue')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(button('Remove Red')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(button('Remove Blue')).toHaveFocus();
    await userEvent.tab();
    await expect.element(button('After')).toHaveFocus();
  });

  it('removes with Delete and Backspace and moves to a neighbour', async () => {
    await render(<Removable />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{Delete}');
    await expect.element(button('Remove Blue')).toHaveFocus();
    await expect.poll(said).toContain('Green removed');
    await userEvent.keyboard('{Backspace}');
    await expect.element(button('Remove Red')).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect.element(page.getByRole('toolbar', { name: 'Colours' })).toHaveFocus();
  });

  it('keeps everything when the parent refuses', async () => {
    const onRemove = vi.fn();
    await render(
      <TagGroup aria-label="Colours" onRemove={onRemove}>
        <Tag value="red">Red</Tag>
      </TagGroup>,
    );
    await button('Remove Red').click();
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('red');
    await expect.element(button('Remove Red')).toBeInTheDocument();
  });

  it('turns filters on and off, one or several', async () => {
    const onValueChange = vi.fn();
    const { rerender } = await render(
      <TagGroup aria-label="Filters" selectionMode="multiple" onValueChange={onValueChange}>
        <Tag value="a">Unpaid</Tag>
        <Tag value="b">Returns</Tag>
      </TagGroup>,
    );
    await button('Unpaid').click();
    await button('Returns').click();
    await expect.element(button('Unpaid')).toHaveAttribute('aria-pressed', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(['a']);

    await rerender(
      <TagGroup aria-label="Filters" selectionMode="single" value={['b']} onValueChange={onValueChange}>
        <Tag value="a">Unpaid</Tag>
        <Tag value="b">Returns</Tag>
      </TagGroup>,
    );
    await button('Unpaid').click();
    expect(onValueChange).toHaveBeenLastCalledWith(['a']);
    await expect.element(button('Returns')).toHaveAttribute('aria-pressed', 'true');
  });

  it('removes a filter with Delete and with its cross', async () => {
    await render(<Removable selectionMode="multiple" />);
    await userEvent.tab();
    await userEvent.keyboard('{Delete}');
    await expect.element(button('Green')).toHaveFocus();
    await button('Remove Blue').click();
    await expect.element(button('Blue')).not.toBeInTheDocument();
  });

  it('is a plain list when nothing can be done with it', async () => {
    await render(
      <TagGroup aria-label="Materials">
        <Tag value="wool">Wool</Tag>
      </TagGroup>,
    );
    await expect.element(page.getByRole('list', { name: 'Materials' })).toBeInTheDocument();
    expect(page.getByRole('button').query()).toBeNull();
  });

  it('can be turned off', async () => {
    await render(<Removable disabled />);
    await expect.element(button('Remove Red')).toHaveAttribute('aria-disabled', 'true');
  });
});

it('mirrors the arrows in a right to left app', async () => {
  await render(
    <LocaleProvider locale="ar">
      <div dir="rtl">
        <Removable />
      </div>
    </LocaleProvider>,
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(page.getByRole('button', { name: /Green/ })).toHaveFocus();
});

it('cuts a long name with an ellipsis', async () => {
  await render(
    <div style={{ width: 200 }}>
      <TagGroup aria-label="Materials">
        <Tag value="long">Waterproof zippers with a very long description</Tag>
      </TagGroup>
    </div>,
  );
  const text = page.getByText('Waterproof zippers with a very long description').element() as HTMLElement;
  expect(getComputedStyle(text).display).toBe('block');
  expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
  expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
});

it('translates the hint about the Delete key', async () => {
  await render(<Removable selectionMode="multiple" labels={{ removeHint: 'Ta bort {name} med Delete' }} />);
  await expect.element(button('Red')).toHaveAccessibleDescription('Ta bort Red med Delete');
});
