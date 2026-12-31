'use client';

import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { ButtonGroup } from '@snitt-ui/react/button-group';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@snitt-ui/react/dropdown-menu';

export default function ButtonGroupSplit() {
  const [last, setLast] = useState('');
  return (
    <div className="grid justify-items-start gap-2">
      <ButtonGroup aria-label="Send invoice">
        <Button onClick={() => setLast('Invoice sent.')}>Send invoice</Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon" aria-label="More ways to send" />}>
            <ChevronDownIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setLast('Invoice scheduled for tomorrow.')}>Send tomorrow</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLast('Draft saved.')}>Save as draft</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
      <p role="status" className="text-sm text-muted-foreground">
        {last}
      </p>
    </div>
  );
}
