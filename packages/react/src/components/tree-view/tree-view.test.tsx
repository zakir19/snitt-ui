import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { checkStates, toggleCheck } from './tree.ts';
import { moveNode, renameNode, TreeItem, TreeView, type TreeNode, type TreeViewProps } from './tree-view.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const data: TreeNode[] = [
  { id: 'docs', label: 'Docs', children: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] },
  { id: 'pics', label: 'Pictures', children: [] },
  { id: 'z', label: 'Zebra' },
];

function Example(props: Partial<TreeViewProps> & { onMoved?: (move: unknown) => void }) {
  const [items, setItems] = useState(data);
  const { onMoved, ...rest } = props;
  return (
    <TreeView
      aria-label="Files"
      items={items}
      onRename={(id, name) => setItems((now) => renameNode(now, id, name))}
      onMove={(move) => {
        onMoved?.(move);
        setItems((now) => moveNode(now, move));
      }}
      {...rest}
    />
  );
}

const row = (name: string) => page.getByRole('treeitem', { name, exact: true });
const names = () =>
  [...document.querySelectorAll('[role="tree"] > [data-tree-row]:not([data-ghost])')].map((node) => node.getAttribute('aria-label'));

describe('TreeView', () => {
  it('ticks down and up', () => {
    expect(toggleCheck(data, new Set(), {}, 'docs').sort()).toEqual(['a', 'b', 'docs']);
    expect(checkStates(data, new Set(['a']), {}).get('docs')).toBe('mixed');
    expect(toggleCheck(data, new Set(['a']), {}, 'b').sort()).toEqual(['a', 'b', 'docs']);
    expect(toggleCheck(data, new Set(['docs']), {}, 'a')).toEqual(['b']);
  });

  it('walks, opens and closes with the arrow keys', async () => {
    await render(<Example />);
    await userEvent.tab();
    await expect.element(row('Docs')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(row('Docs')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(row('Alpha')).toHaveFocus();
    await expect.element(row('Alpha')).toHaveAttribute('aria-level', '2');
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
    await expect.element(row('Docs')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(row('Zebra')).toHaveFocus();
    await userEvent.keyboard('{Home}{ArrowLeft}');
    await expect.element(row('Docs')).toHaveAttribute('aria-expanded', 'false');
  });

  it('jumps by typing and opens all siblings with a star', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('*');
    await expect.element(row('Alpha')).toBeVisible();
    await userEvent.keyboard('be');
    await expect.element(row('Beta')).toHaveFocus();
  });

  it('chooses one row, controlled or not', async () => {
    const onValueChange = vi.fn();
    const onAction = vi.fn();
    await render(<Example selectionMode="single" onValueChange={onValueChange} onAction={onAction} />);
    await row('Zebra').click();
    expect(onValueChange).toHaveBeenLastCalledWith(['z']);
    expect(onAction).toHaveBeenCalledOnce();
    await expect.element(row('Zebra')).toHaveAttribute('aria-selected', 'true');
    await row('Docs').click();
    await expect.element(row('Docs')).toHaveAttribute('aria-selected', 'true');
    await expect.element(row('Alpha')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('ticks a branch and shows a part as mixed', async () => {
    await render(<Example selectionMode="multiple" defaultExpanded={['docs']} />);
    await row('Alpha').click();
    await expect.element(row('Docs')).toHaveAttribute('aria-checked', 'mixed');
    await row('Docs').click();
    await expect.element(row('Beta')).toHaveAttribute('aria-checked', 'true');
    await expect.element(row('Docs')).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await expect.element(row('Alpha')).toHaveAttribute('aria-checked', 'false');
  });

  it('loads children the first time, and can try again', async () => {
    let tries = 0;
    const loadChildren = vi.fn(async () => {
      tries += 1;
      if (tries === 1) throw new Error('offline');
      return [{ id: 'oslo', label: 'Oslo' }];
    });
    await render(<TreeView aria-label="Shops" items={[{ id: 'no', label: 'Norway', hasChildren: true }]} loadChildren={loadChildren} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(row('Could not load. Try again')).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.element(row('Oslo')).toBeVisible();
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it('renames with F2 and gives focus back', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{End}{F2}');
    const input = page.getByRole('textbox', { name: 'New name for Zebra' });
    await expect.element(input).toHaveFocus();
    await input.fill('Zulu');
    await userEvent.keyboard('{Enter}');
    await expect.element(row('Zulu')).toHaveFocus();
    await userEvent.keyboard('{F2}');
    await userEvent.keyboard('nothing{Escape}');
    await expect.element(row('Zulu')).toHaveFocus();
  });

  it('moves a row with cut and paste', async () => {
    const onMoved = vi.fn();
    await render(<Example onMoved={onMoved} />);
    await userEvent.tab();
    await userEvent.keyboard('{End}{Control>}x{/Control}{Home}{Control>}v{/Control}');
    expect(onMoved).toHaveBeenCalledExactlyOnceWith({ id: 'z', parent: 'docs', index: 2 });
    await expect.poll(names).toEqual(['Docs', 'Alpha', 'Beta', 'Zebra', 'Pictures']);
    await expect.element(row('Zebra')).toHaveFocus();
  });

  it('moves a row by dragging it onto a folder, but never into itself', async () => {
    const onMoved = vi.fn();
    await render(<Example onMoved={onMoved} defaultExpanded={['docs']} />);
    await userEvent.dragAndDrop(row('Docs'), row('Alpha'));
    expect(onMoved).not.toHaveBeenCalled();
    await userEvent.dragAndDrop(row('Zebra'), row('Pictures'));
    expect(onMoved).toHaveBeenCalledExactlyOnceWith({ id: 'z', parent: 'pics', index: 0 });
  });

  it('says which folder a row moved to, or that it is at the top level', async () => {
    await render(<Example defaultExpanded={['docs']} />);
    const said = () => [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join(' ');
    await userEvent.dragAndDrop(row('Zebra'), row('Pictures'));
    await expect.poll(said).toContain('Zebra moved to Pictures');
    await userEvent.dragAndDrop(row('Alpha'), row('Docs'), { targetPosition: { x: 20, y: 2 } });
    await expect.poll(said).toContain('Alpha moved to the top level');
  });

  it('takes TreeItem parts', async () => {
    await render(
      <TreeView aria-label="Access" defaultExpanded={['orders']}>
        <TreeItem value="orders" label="Orders">
          <TreeItem value="see" label="See orders" />
        </TreeItem>
      </TreeView>,
    );
    await expect.element(row('See orders')).toHaveAttribute('aria-level', '2');
  });

  it('makes only the rows in view of a long tree, and can still reach the end', async () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({ id: `n${i}`, label: `Row ${i}` }));
    await render(<TreeView aria-label="Long" items={many} virtualized className="h-64" />);
    expect(document.querySelectorAll('[data-tree-row]').length).toBeLessThan(60);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    await expect.element(row('Row 999')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(row('Row 0')).toHaveFocus();
  });

  it('keeps ticks for rows that are not loaded yet', () => {
    expect(toggleCheck(data, new Set(['later']), {}, 'z').sort()).toEqual(['later', 'z']);
  });

  it('leaves disabled rows alone when ticking and clearing everything', async () => {
    const onValueChange = vi.fn();
    const items = [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta', disabled: true }];
    await render(<TreeView aria-label="Access" items={items} selectionMode="multiple" onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(onValueChange).toHaveBeenLastCalledWith(['a']);
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it('reads what is at the end of a row, and takes TreeItems in a fragment', async () => {
    const onBlur = vi.fn();
    await render(
      <>
        <TreeView aria-label="Files" onBlur={onBlur}>
          <>
            <TreeItem value="a b" label="Invoices" meta="12 files" />
          </>
        </TreeView>
        <button type="button">after</button>
      </>,
    );
    await expect.element(row('Invoices')).toHaveAccessibleDescription('12 files');
    await userEvent.tab();
    await userEvent.tab();
    expect(onBlur).toHaveBeenCalled();
  });
});
