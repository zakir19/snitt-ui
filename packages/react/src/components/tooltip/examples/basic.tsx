import { ArchiveIcon, CopyIcon, PrinterIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@snitt-ui/react/tooltip';

const actions = [
  { name: 'Print packing slip', icon: PrinterIcon },
  { name: 'Duplicate', icon: CopyIcon },
  { name: 'Archive', icon: ArchiveIcon },
  { name: 'Move to the recycle bin', icon: Trash2Icon },
];

export default function TooltipBasic() {
  return (
    <TooltipProvider>
      <div className="flex justify-center gap-1 pt-10">
        {actions.map(({ name, icon: Icon }) => (
          <Tooltip key={name}>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon" aria-label={name}>
                  <Icon />
                </Button>
              }
            />
            <TooltipContent>{name}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
