import { MinusIcon, PlusIcon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { ButtonGroup } from '@snitt-ui/react/button-group';

export default function ButtonGroupVertical() {
  return (
    <ButtonGroup orientation="vertical" aria-label="Map zoom">
      <Button variant="outline" size="icon" aria-label="Zoom in">
        <PlusIcon aria-hidden="true" />
      </Button>
      <Button variant="outline" size="icon" aria-label="Zoom out">
        <MinusIcon aria-hidden="true" />
      </Button>
    </ButtonGroup>
  );
}
