import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  KanbanMenu,
  moveCard,
  type KanbanOrder,
} from './kanban.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const names: Record<string, string> = { todo: 'To do', doing: 'Doing', done: 'Done' };

function Example({ onReorder, onColumns }: { onReorder?: (order: KanbanOrder) => void; onColumns?: (order: string[]) => void }) {
  const [columns, setColumns] = useState(Object.keys(names));
  const [order, setOrder] = useState<KanbanOrder>({ todo: ['Zip', 'Call'], doing: ['Count'], done: [] });
  return (
    <div className="w-[56rem]">
      <Kanban
        aria-label="Tasks"
        onReorder={(next) => {
          onReorder?.(next);
          setOrder(next);
        }}
        onColumnReorder={
          onColumns
            ? (next) => {
                onColumns(next);
                setColumns(next);
              }
            : undefined
        }
      >
        {columns.map((column) => (
          <KanbanColumn key={column} value={column} label={names[column] ?? column} limit={column === 'doing' ? 2 : undefined}>
            <KanbanColumnHeader />
            <KanbanCards>
              {order[column]?.map((card) => (
                <KanbanCard key={card} value={card} label={card}>
                  {card}
                  <KanbanMenu />
                </KanbanCard>
              ))}
            </KanbanCards>
          </KanbanColumn>
        ))}
      </Kanban>
    </div>
  );
}

const card = (name: string) => page.getByRole('listitem').filter({ hasText: name });
const list = (name: string) => page.getByRole('list', { name });
const cardsIn = (name: string) =>
  [...document.querySelectorAll(`ul[aria-label="${name}"] > [data-sortable-item]:not([data-ghost])`)].map(
    (node) => node.getAttribute('data-sortable-item'),
  );
const said = () => [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join(' ');

describe('Kanban', () => {
  it('works out the new order of every column', () => {
    expect(moveCard({ a: ['1', '2'], b: [] }, { id: '1', from: { list: 'a', index: 0 }, to: { list: 'b', index: 0 } })).toEqual(
      { a: ['2'], b: ['1'] },
    );
  });

  it('drags a card into an empty column', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.dragAndDrop(card('Zip'), list('Done'));
    expect(onReorder).toHaveBeenCalledExactlyOnceWith({ todo: ['Call'], doing: ['Count'], done: ['Zip'] });
    await expect.poll(() => cardsIn('Done')).toEqual(['Zip']);
    await settled();
    expect(document.querySelectorAll('[data-ghost]')).toHaveLength(0);
  });

  it('moves a card across columns with the keyboard and keeps focus on it', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.tab();
    await expect.element(card('Zip')).toHaveFocus();
    await userEvent.keyboard(' {ArrowRight}');
    await expect.poll(said).toContain('Zip, moved to Doing, position 1 of 2');
    await userEvent.keyboard(' ');
    expect(onReorder).toHaveBeenCalledExactlyOnceWith({ todo: ['Call'], doing: ['Zip', 'Count'], done: [] });
    await expect.element(card('Zip')).toHaveFocus();
    await expect.element(page.getByText('Cards: 2 of 2. Full')).toBeInTheDocument();
  });

  it('skips a full column', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await userEvent.tab();
    await userEvent.keyboard(' {ArrowRight} ');
    // Doing is full now: Call goes past it.
    (document.querySelector('[data-sortable-item="Call"]') as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowRight} ');
    await expect.poll(() => cardsIn('Done')).toEqual(['Call']);
    expect(cardsIn('Doing')).toEqual(['Zip', 'Count']);
  });

  it('moves a card to another column from its menu', async () => {
    const onReorder = vi.fn();
    await render(<Example onReorder={onReorder} />);
    await page.getByRole('button', { name: 'Actions for Call' }).click();
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('menuitem', { name: 'Done' }).click();
    expect(onReorder).toHaveBeenCalledExactlyOnceWith({ todo: ['Zip'], doing: ['Count'], done: ['Call'] });
    await expect.poll(said).toContain('Call dropped, Done, position 1 of 1');
  });

  it('names the list only when there are several to tell apart', async () => {
    await render(<Example onColumns={() => {}} />);
    (page.getByRole('button', { name: 'Reorder column To do' }).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowRight}');
    await expect.poll(said).toContain('To do, moved to position 2 of 3');
    await userEvent.keyboard('{Escape}');
    await expect.poll(said).toContain('Cancelled. To do is back, position 1 of 3');
  });

  it('reorders columns with their grips', async () => {
    const onColumns = vi.fn();
    await render(<Example onColumns={onColumns} />);
    (page.getByRole('button', { name: 'Reorder column To do' }).element() as HTMLElement).focus();
    await userEvent.keyboard(' {ArrowRight} ');
    expect(onColumns).toHaveBeenCalledExactlyOnceWith(['doing', 'todo', 'done']);
    await expect.element(page.getByRole('button', { name: 'Reorder column To do' })).toHaveFocus();
  });
});
