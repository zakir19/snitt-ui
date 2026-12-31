import { Dock, DockItem } from '@snitt-ui/react/dock';
import { BoldIcon, ItalicIcon, LinkIcon, ListIcon } from 'lucide-react';

export default function DockStill() {
  return (
    <div className="flex h-32 flex-col justify-end p-3">
      <Dock aria-label="Formatting" magnification={1}>
        <DockItem label="Bold">
          <BoldIcon aria-hidden="true" />
        </DockItem>
        <DockItem label="Italic">
          <ItalicIcon aria-hidden="true" />
        </DockItem>
        <DockItem label="Link">
          <LinkIcon aria-hidden="true" />
        </DockItem>
        <DockItem label="List" disabled>
          <ListIcon aria-hidden="true" />
        </DockItem>
      </Dock>
    </div>
  );
}
