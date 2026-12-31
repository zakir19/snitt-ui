'use client';

import { PanelLeftIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup, usePanelRef } from '@snitt-ui/react/resizable';

export default function ResizableCollapsible() {
  const filters = usePanelRef();
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full max-w-xl gap-2">
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        aria-expanded={open}
        onClick={() => (filters.current?.isCollapsed() ? filters.current.expand() : filters.current?.collapse())}
      >
        <PanelLeftIcon className="rtl:-scale-x-100" />
        Filters
      </Button>
      <ResizablePanelGroup className="h-56!">
        <ResizablePanel
          panelRef={filters}
          collapsible
          defaultSize="35%"
          minSize={104}
          onResize={(size) => setOpen(size.inPixels > 0)}
        >
          <div className="grid gap-2 p-4 text-sm whitespace-nowrap">
            <p className="font-medium">Filters</p>
            <p className="text-muted-foreground">Status</p>
            <p className="text-muted-foreground">Country</p>
            <p className="text-muted-foreground">Order date</p>
          </div>
        </ResizablePanel>
        <ResizableHandle aria-label="Resize filters" />
        <ResizablePanel minSize={120}>
          <p className="p-4 text-sm">48 orders from Sweden and Norway.</p>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
