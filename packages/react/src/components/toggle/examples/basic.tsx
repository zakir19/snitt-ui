import { PinIcon } from 'lucide-react';
import { Toggle } from '@snitt-ui/react/toggle';

export default function ToggleBasic() {
  return (
    <Toggle>
      <PinIcon aria-hidden="true" />
      Pin order
    </Toggle>
  );
}
