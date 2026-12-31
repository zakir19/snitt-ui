import { ArchiveIcon, DownloadIcon, PrinterIcon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { ButtonGroup } from '@snitt-ui/react/button-group';

export default function ButtonGroupBasic() {
  return (
    <ButtonGroup aria-label="Order actions">
      <Button variant="secondary">
        <PrinterIcon aria-hidden="true" />
        Print
      </Button>
      <Button variant="secondary">
        <DownloadIcon aria-hidden="true" />
        Export
      </Button>
      <Button variant="secondary" size="icon" aria-label="Archive order">
        <ArchiveIcon aria-hidden="true" />
      </Button>
    </ButtonGroup>
  );
}
