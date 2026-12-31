'use client';

import { CopyIcon, DownloadIcon, MoreHorizontalIcon, PrinterIcon, SendIcon, Trash2Icon } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@snitt-ui/react/dropdown-menu';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@snitt-ui/react/toolbar';

export default function ToolbarOverflow() {
  const wide = useMediaQuery('(min-width: 40rem)', true);
  return (
    <Toolbar aria-label="Invoice 2041">
      <ToolbarButton>
        <SendIcon />
        Send
      </ToolbarButton>
      <ToolbarButton>
        <DownloadIcon />
        Download
      </ToolbarButton>
      <ToolbarSeparator />
      {wide ? (
        <>
          <ToolbarButton>
            <PrinterIcon />
            Print
          </ToolbarButton>
          <ToolbarButton>
            <CopyIcon />
            Duplicate
          </ToolbarButton>
        </>
      ) : null}
      <DropdownMenu>
        <ToolbarButton aria-label="More actions" render={<DropdownMenuTrigger />}>
          <MoreHorizontalIcon />
        </ToolbarButton>
        <DropdownMenuContent align="end">
          {wide ? null : (
            <>
              <DropdownMenuItem>
                <PrinterIcon />
                Print
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CopyIcon />
                Duplicate
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem variant="destructive">
            <Trash2Icon />
            Delete invoice
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Toolbar>
  );
}
