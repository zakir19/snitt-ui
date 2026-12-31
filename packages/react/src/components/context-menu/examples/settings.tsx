import { useState } from 'react';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@snitt-ui/react/context-menu';

export default function ContextMenuSettings() {
  const [prices, setPrices] = useState(true);
  const [sort, setSort] = useState('newest');
  return (
    <ContextMenu>
      <ContextMenuTrigger className="grid h-36 max-w-sm place-items-center rounded-xl bg-card p-4 text-center text-sm text-muted-foreground data-popup-open:bg-accent data-popup-open:text-accent-foreground">
        Product list. Right click or hold for view settings.
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuCheckboxItem checked={prices} onCheckedChange={setPrices}>
          Show prices
        </ContextMenuCheckboxItem>
        <ContextMenuSeparator />
        <ContextMenuGroup>
          <ContextMenuLabel>Sort by</ContextMenuLabel>
          <ContextMenuRadioGroup value={sort} onValueChange={setSort}>
            <ContextMenuRadioItem value="newest">Newest first</ContextMenuRadioItem>
            <ContextMenuRadioItem value="name">Name</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
        </ContextMenuGroup>
        <ContextMenuSeparator />
        <ContextMenuSub>
          <ContextMenuSubTrigger>Export</ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem>As a spreadsheet</ContextMenuItem>
            <ContextMenuItem>As a PDF price list</ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  );
}
