'use client';

import { PackageIcon, ReceiptIcon, UserPlusIcon } from 'lucide-react';
import { useState } from 'react';
import { SpeedDial, SpeedDialContent, SpeedDialItem, SpeedDialTrigger } from '@snitt-ui/react/speed-dial';

export default function SpeedDialBasic() {
  const [last, setLast] = useState('');
  return (
    <div className="flex h-64 w-full max-w-sm items-end justify-between gap-3">
      <p role="status" className="text-sm text-muted-foreground">
        {last}
      </p>
      <SpeedDial>
        <SpeedDialTrigger aria-label="Create" />
        <SpeedDialContent>
          <SpeedDialItem icon={<PackageIcon />} onClick={() => setLast('New product started.')}>
            New product
          </SpeedDialItem>
          <SpeedDialItem icon={<UserPlusIcon />} onClick={() => setLast('New customer started.')}>
            New customer
          </SpeedDialItem>
          <SpeedDialItem icon={<ReceiptIcon />} onClick={() => setLast('New invoice started.')}>
            New invoice
          </SpeedDialItem>
        </SpeedDialContent>
      </SpeedDial>
    </div>
  );
}
