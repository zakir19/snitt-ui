import { CircleIcon, HandIcon, MousePointer2Icon, SquareIcon, TypeIcon } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@snitt-ui/react/toolbar';

export default function ToolbarVertical() {
  return (
    <Toolbar orientation="vertical" aria-label="Label designer">
      <ToggleGroup orientation="vertical" defaultValue={['select']} aria-label="Tool">
        <ToggleGroupItem value="select" aria-label="Select">
          <MousePointer2Icon />
        </ToggleGroupItem>
        <ToggleGroupItem value="move" aria-label="Move">
          <HandIcon />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Add text">
        <TypeIcon />
      </ToolbarButton>
      <ToolbarButton aria-label="Add rectangle">
        <SquareIcon />
      </ToolbarButton>
      <ToolbarButton aria-label="Add circle">
        <CircleIcon />
      </ToolbarButton>
    </Toolbar>
  );
}
