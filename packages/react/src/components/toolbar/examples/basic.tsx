import { BoldIcon, ItalicIcon, LinkIcon, Redo2Icon, UnderlineIcon, Undo2Icon } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarLink, ToolbarSeparator } from '@snitt-ui/react/toolbar';

export default function ToolbarBasic() {
  return (
    <Toolbar aria-label="Product description">
      <ToolbarGroup aria-label="History">
        <ToolbarButton aria-label="Undo">
          <Undo2Icon />
        </ToolbarButton>
        <ToolbarButton aria-label="Redo" disabled>
          <Redo2Icon />
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToggleGroup multiple defaultValue={['bold']} aria-label="Text style">
        <ToggleGroupItem value="bold" aria-label="Bold">
          <BoldIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <ItalicIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <UnderlineIcon />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton>
        <LinkIcon />
        Add link
      </ToolbarButton>
      <ToolbarLink href="#history">Saved 2 min ago</ToolbarLink>
    </Toolbar>
  );
}
