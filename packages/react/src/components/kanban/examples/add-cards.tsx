import { PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { DropdownMenuItem } from '@snitt-ui/react/dropdown-menu';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  KanbanMenu,
  type KanbanOrder,
} from '@snitt-ui/react/kanban';

const columns = [
  { id: 'ideas', name: 'Ideas' },
  { id: 'next', name: 'Next week' },
];

export default function KanbanAddCards() {
  const [order, setOrder] = useState<KanbanOrder>({ ideas: ['Window display for winter'], next: [] });
  const [added, setAdded] = useState(1);

  return (
    <Kanban aria-label="Plans" onReorder={setOrder}>
      {columns.map((column) => (
        <KanbanColumn key={column.id} value={column.id} label={column.name}>
          <KanbanColumnHeader>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Add a card to ${column.name}`}
              onClick={() => {
                setOrder({ ...order, [column.id]: [...(order[column.id] ?? []), `Idea number ${added + 1}`] });
                setAdded(added + 1);
              }}
            >
              <PlusIcon />
            </Button>
          </KanbanColumnHeader>
          <KanbanCards>
            {order[column.id]?.map((title) => (
              <KanbanCard key={title} value={title} label={title}>
                {title}
                <KanbanMenu>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() =>
                      setOrder({ ...order, [column.id]: (order[column.id] ?? []).filter((card) => card !== title) })
                    }
                  >
                    <Trash2Icon />
                    Delete
                  </DropdownMenuItem>
                </KanbanMenu>
              </KanbanCard>
            ))}
          </KanbanCards>
        </KanbanColumn>
      ))}
    </Kanban>
  );
}
