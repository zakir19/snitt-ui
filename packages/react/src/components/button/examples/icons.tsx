import { DownloadIcon, PlusIcon, SettingsIcon } from 'lucide-react';
import { Button, ButtonIcon } from '@snitt-ui/react/button';

export default function ButtonIcons() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <ButtonIcon>
          <PlusIcon />
        </ButtonIcon>
        New order
      </Button>
      <Button variant="secondary">
        Download invoice
        <ButtonIcon side="end">
          <DownloadIcon />
        </ButtonIcon>
      </Button>
      <Button variant="outline" size="icon" aria-label="Open settings">
        <SettingsIcon />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Add a line">
        <PlusIcon />
      </Button>
    </div>
  );
}
