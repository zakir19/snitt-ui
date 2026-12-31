import { BoldIcon, ItalicIcon, LinkIcon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@snitt-ui/react/tooltip';

const tools = [
  { name: 'Bold', shortcut: 'mod+b', icon: BoldIcon },
  { name: 'Italic', shortcut: 'mod+i', icon: ItalicIcon },
  { name: 'Add a link', shortcut: 'mod+k', icon: LinkIcon },
];

export default function TooltipShortcut() {
  return (
    <TooltipProvider>
      <div className="flex justify-center gap-1 pt-10">
        {tools.map(({ name, shortcut, icon: Icon }) => (
          <Tooltip key={name}>
            <TooltipTrigger
              render={
                <Button variant="secondary" size="icon" aria-label={name}>
                  <Icon />
                </Button>
              }
            />
            <TooltipContent shortcut={shortcut}>{name}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
