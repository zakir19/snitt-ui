import { ArchiveIcon, CopyIcon, DownloadIcon, PrinterIcon, TrashIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { DropdownMenuItem } from '@snitt-ui/react/dropdown-menu';
import { OverflowList, OverflowListItem } from '@snitt-ui/react/overflow-list';
import { Toggle } from '@snitt-ui/react/toggle';

const actions = [
  { name: 'Print', icon: PrinterIcon },
  { name: 'Duplicate', icon: CopyIcon },
  { name: 'Export', icon: DownloadIcon },
  { name: 'Archive', icon: ArchiveIcon },
  { name: 'Delete order', icon: TrashIcon },
];

export default function OverflowListActions() {
  const [narrow, setNarrow] = useState(false);
  const [done, setDone] = useState('');
  return (
    <div className="grid w-full max-w-xl min-w-0 justify-items-start gap-3">
      <Toggle pressed={narrow} onPressedChange={setNarrow} variant="outline" size="sm">
        Narrow
      </Toggle>
      <div className={narrow ? 'w-72 max-w-full min-w-0' : 'w-full min-w-0'}>
        <OverflowList aria-label="Order actions" role="group">
          {actions.map(({ name, icon: Icon }) => (
            <OverflowListItem
              key={name}
              menu={
                <DropdownMenuItem onClick={() => setDone(name)}>
                  <Icon aria-hidden="true" />
                  {name}
                </DropdownMenuItem>
              }
            >
              <Button variant="secondary" size="sm" onClick={() => setDone(name)}>
                <Icon aria-hidden="true" />
                {name}
              </Button>
            </OverflowListItem>
          ))}
        </OverflowList>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {done ? `${done} chosen` : null}
      </p>
    </div>
  );
}
