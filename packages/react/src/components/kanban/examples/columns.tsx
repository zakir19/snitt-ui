import { useState } from 'react';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  type KanbanOrder,
} from '@snitt-ui/react/kanban';

const names: Record<string, string> = { new: 'New', packed: 'Packed', sent: 'Sent' };

export default function KanbanReorderColumns() {
  const [columns, setColumns] = useState(Object.keys(names));
  const [order, setOrder] = useState<KanbanOrder>({ new: ['1044', '1043'], packed: ['1041'], sent: [] });
  return (
    <Kanban aria-label="Orders" onReorder={setOrder} onColumnReorder={setColumns}>
      {columns.map((column) => (
        <KanbanColumn key={column} value={column} label={names[column] ?? column}>
          <KanbanColumnHeader />
          <KanbanCards>
            {order[column]?.map((id) => (
              <KanbanCard key={id} value={id} label={`Order ${id}`}>
                Order {id}
              </KanbanCard>
            ))}
          </KanbanCards>
        </KanbanColumn>
      ))}
    </Kanban>
  );
}
