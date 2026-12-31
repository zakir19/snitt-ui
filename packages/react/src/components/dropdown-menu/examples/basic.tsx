import { CopyIcon, PencilIcon, PrinterIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@snitt-ui/react/dropdown-menu';

export default function DropdownMenuBasic() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary">Order actions</Button>} />
      <DropdownMenuContent className="w-56">
        <DropdownMenuItem shortcut="f2">
          <PencilIcon />
          Edit order
        </DropdownMenuItem>
        <DropdownMenuItem shortcut="mod+d">
          <CopyIcon />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <PrinterIcon />
          Print label
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Trash2Icon />
          Cancel order
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
