import { useState } from 'react';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  KanbanMenu,
  type KanbanOrder,
} from '@snitt-ui/react/kanban';

const tasks: Record<string, { title: string; who: string }> = {
  zip: { title: 'Replace the zip on order 1042', who: 'Noor Haddad' },
  call: { title: 'Call Aksel about the tent return', who: 'Maja Lindqvist' },
  stock: { title: 'Count the wool socks', who: 'Jonas Ek' },
  photo: { title: 'Photograph the autumn jackets', who: 'Maja Lindqvist' },
  invoice: { title: 'Send the invoice for order 1038', who: 'Jonas Ek' },
};

const columns = [
  { id: 'todo', name: 'To do' },
  { id: 'doing', name: 'In progress', limit: 2 },
  { id: 'done', name: 'Done' },
];

export default function KanbanBasic() {
  const [order, setOrder] = useState<KanbanOrder>({ todo: ['zip', 'call', 'stock'], doing: ['photo'], done: ['invoice'] });
  return (
    <Kanban aria-label="Shop tasks" onReorder={setOrder}>
      {columns.map((column) => (
        <KanbanColumn key={column.id} value={column.id} label={column.name} limit={column.limit}>
          <KanbanColumnHeader />
          <KanbanCards>
            {order[column.id]?.map((id) => (
              <KanbanCard key={id} value={id} label={tasks[id]?.title ?? id}>
                <p>{tasks[id]?.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{tasks[id]?.who}</p>
                <KanbanMenu />
              </KanbanCard>
            ))}
          </KanbanCards>
        </KanbanColumn>
      ))}
    </Kanban>
  );
}
