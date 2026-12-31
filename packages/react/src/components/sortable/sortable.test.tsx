import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { moveItem, Sortable, SortableHandle, SortableItem, SortableMenu } from './sortable.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const names = ['Shell jacket', 'Fleece', 'Boots', 'Socks'];

function Example({ onReorder, handle = true }: { onReorder?: (order: string[]) => void; handle?: boolean }) {
  const [order, setOrder] = useState(names);
  return (
    <div className="w-80">
      <Sortable
        aria-label="Products"
        onReorder={(next) => {
          onReorder?.(next);
          setOrder(next);
        }}
      >
        {order.map((name) => (
          <SortableItem key={name} value={name} label={name} disabled={name === 'Socks'}>
            {handle ? <SortableHandle /> : null}
            {name}
            {handle ? <SortableMenu /> : null}
          </SortableItem>
        ))}
      </Sortable>
    </div>
  );
}

const grip = (name: string) => page.getByRole('button', { name: `Reorder ${name}` });
const rows = () =>
  [...document.querySelectorAll('[data-sortable-item]:not([data-ghost])')].map((row) => row.getAttribute('data-sortable-item'));
const said = () => [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join(' ');

describe('Sortable', () => {
  it('moves an array entry', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });

  it('reorders from the keyboard, says where the item is and keeps focus', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.tab();
    await expect.element(grip('Shell jacket')).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.poll(said).toContain('Shell jacket picked up, position 1 of 4');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.poll(said).toContain('Shell jacket, moved to position 3 of 4');
    expect(onReorder).not.toHaveBeenCalled();
    await userEvent.keyboard(' ');
    expect(onReorder).toHaveBeenCalledExactlyOnceWith(['Fleece', 'Boots', 'Shell jacket', 'Socks']);
    await expect.poll(rows).toEqual(['Fleece', 'Boots', 'Shell jacket', 'Socks']);
    await expect.element(grip('Shell jacket')).toHaveFocus();
    await expect.poll(said).toContain('Shell jacket dropped at position 3 of 4');
    await settled();
    expect(document.querySelectorAll('[data-ghost]')).toHaveLength(0);
  });

  it('picks up with Enter, goes to the ends with Home and End, and cancels with Escape', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}{End}');
    await expect.poll(said).toContain('position 4 of 4');
    await userEvent.keyboard('{Home}{End}{Escape}');
    await expect.poll(said).toContain('Cancelled. Shell jacket is back at position 1 of 4');
    expect(onReorder).not.toHaveBeenCalled();
    await expect.element(grip('Shell jacket')).toHaveFocus();
  });

  it('puts the item back when focus leaves', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.tab();
    await userEvent.keyboard(' {ArrowDown}');
    await userEvent.tab();
    expect(onReorder).not.toHaveBeenCalled();
    await settled();
    expect(document.querySelectorAll('[data-ghost]')).toHaveLength(0);
  });

  it('reorders by dragging the handle', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.dragAndDrop(grip('Shell jacket'), grip('Boots'));
    expect(onReorder).toHaveBeenCalledExactlyOnceWith(['Fleece', 'Boots', 'Shell jacket', 'Socks']);
    await settled();
    expect(document.querySelectorAll('[data-ghost]')).toHaveLength(0);
    for (const row of document.querySelectorAll<HTMLElement>('[data-sortable-item]')) {
      expect(row.style.translate).toBe('');
      expect(row.style.opacity).toBe('');
    }
  });

  it('picks up the whole row when there is no handle, but never a disabled one', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} handle={false} />);
    const row = (name: string) => page.getByRole('listitem').filter({ hasText: name });
    await userEvent.dragAndDrop(row('Socks'), row('Shell jacket'));
    expect(onReorder).not.toHaveBeenCalled();
    await userEvent.dragAndDrop(row('Fleece'), row('Shell jacket'));
    expect(onReorder).toHaveBeenCalledExactlyOnceWith(['Fleece', 'Shell jacket', 'Boots', 'Socks']);
  });

  it('moves without dragging from the menu', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await page.getByRole('button', { name: 'Actions for Shell jacket' }).click();
    await expect.element(page.getByRole('menuitem', { name: 'Move up' })).toHaveAttribute('aria-disabled', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('menuitem', { name: 'Move down' }).click();
    expect(onReorder).toHaveBeenCalledExactlyOnceWith(['Fleece', 'Shell jacket', 'Boots', 'Socks']);
    await expect.poll(said).toContain('Shell jacket dropped at position 2 of 4');
  });
});
