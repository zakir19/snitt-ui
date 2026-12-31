import { CopyIcon, EllipsisIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@snitt-ui/react/context-menu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@snitt-ui/react/dropdown-menu';

export default function ContextMenuBasic() {
  const [last, setLast] = useState('');
  return (
    <div className="grid max-w-sm grid-cols-1 gap-2">
      <ContextMenu>
        <div className="flex items-center gap-2 rounded-xl bg-card p-2">
          <ContextMenuTrigger aria-label="Order 5821, more actions" className="min-w-0 flex-1 rounded-lg p-2 text-sm data-popup-open:bg-accent">
            <p className="font-medium">Order 5821</p>
            <p className="truncate text-muted-foreground">Aksel Berg, 2 733 kr. Right click or hold.</p>
          </ContextMenuTrigger>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" aria-label="Actions for order 5821">
                  <EllipsisIcon />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setLast('Editing order 5821.')}>
                <PencilIcon />
                Edit order
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLast('Order 5821 duplicated.')}>
                <CopyIcon />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setLast('Order 5821 cancelled.')}>
                <Trash2Icon />
                Cancel order
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <ContextMenuContent className="w-56">
          <ContextMenuItem onClick={() => setLast('Editing order 5821.')}>
            <PencilIcon />
            Edit order
          </ContextMenuItem>
          <ContextMenuItem onClick={() => setLast('Order 5821 duplicated.')}>
            <CopyIcon />
            Duplicate
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={() => setLast('Order 5821 cancelled.')}>
            <Trash2Icon />
            Cancel order
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <p role="status" className="text-sm text-muted-foreground">
        {last}
      </p>
    </div>
  );
}
