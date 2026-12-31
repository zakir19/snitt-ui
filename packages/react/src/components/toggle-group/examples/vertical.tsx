import { MousePointer2Icon, PenLineIcon, SquareIcon, TypeIcon } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';

export default function ToggleGroupVertical() {
  return (
    <ToggleGroup orientation="vertical" defaultValue={['select']} aria-label="Drawing tool">
      <ToggleGroupItem value="select" aria-label="Select">
        <MousePointer2Icon />
      </ToggleGroupItem>
      <ToggleGroupItem value="pen" aria-label="Pen">
        <PenLineIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="shape" aria-label="Rectangle">
        <SquareIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="text" aria-label="Text">
        <TypeIcon />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
