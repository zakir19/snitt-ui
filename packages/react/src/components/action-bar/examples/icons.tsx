'use client';

import { DownloadIcon, PrinterIcon, TagIcon } from 'lucide-react';
import { useState } from 'react';
import { ActionBar, ActionBarButton, ActionBarCount } from '@snitt-ui/react/action-bar';
import { Button } from '@snitt-ui/react/button';

export default function ActionBarIcons() {
  const [count, setCount] = useState(12);
  return (
    <div className="grid w-full max-w-md justify-items-center gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => setCount((value) => value + 1)}>
          Select one more product
        </Button>
        <Button variant="ghost" onClick={() => setCount((value) => Math.max(0, value - 1))}>
          Select one less
        </Button>
      </div>
      <ActionBar count={count} onClear={() => setCount(0)}>
        <ActionBarCount />
        <ActionBarButton>
          <PrinterIcon aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Print</span>
        </ActionBarButton>
        <ActionBarButton>
          <DownloadIcon aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Export</span>
        </ActionBarButton>
        <ActionBarButton>
          <TagIcon aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Tag</span>
        </ActionBarButton>
      </ActionBar>
    </div>
  );
}
