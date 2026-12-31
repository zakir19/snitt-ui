import { Button } from '@snitt-ui/react/button';
import { StatusDot, type Status } from '@snitt-ui/react/status-dot';
import { useState } from 'react';

const ORDER: Status[] = ['online', 'away', 'busy', 'offline'];
const WORDS = { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' };

export default function StatusDotChange() {
  const [status, setStatus] = useState<Status>('online');
  return (
    <div className="flex items-center gap-4 text-sm">
      <p className="flex w-20 items-center gap-2" role="status">
        <StatusDot status={status} label="" className="size-3" />
        {WORDS[status]}
      </p>
      <Button variant="outline" size="sm" onClick={() => setStatus(ORDER[(ORDER.indexOf(status) + 1) % ORDER.length]!)}>
        Change status
      </Button>
    </div>
  );
}
