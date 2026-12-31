import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { ButtonGroup, ButtonGroupText } from '@snitt-ui/react/button-group';

export default function ButtonGroupNested() {
  return (
    <ButtonGroup aria-label="Invoice list controls">
      <ButtonGroup aria-label="Pages">
        <Button variant="secondary" size="icon" aria-label="Previous page">
          <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
        <ButtonGroupText>2 of 9</ButtonGroupText>
        <Button variant="secondary" size="icon" aria-label="Next page">
          <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
      </ButtonGroup>
      <ButtonGroup aria-label="List actions">
        <Button variant="secondary">Refresh</Button>
      </ButtonGroup>
    </ButtonGroup>
  );
}
