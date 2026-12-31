import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { StatusIcon, type StatusIconStatus } from '@snitt-ui/react/status-icon';
import { Swap } from '@snitt-ui/react/swap';

const TEXT: Record<StatusIconStatus, string> = {
  idle: 'Ready to upload',
  pending: 'Uploading 3 photos',
  success: '3 photos uploaded',
  error: 'Upload failed',
  warning: '1 photo skipped',
};

export default function StatusIconBasic() {
  const [status, setStatus] = useState<StatusIconStatus>('idle');

  function upload() {
    setStatus('pending');
    setTimeout(() => setStatus('success'), 1400);
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="secondary" onClick={upload} disabled={status === 'pending'} focusableWhenDisabled>
        Upload
      </Button>
      <p role="status" className="flex items-center gap-2 text-sm">
        <StatusIcon status={status} className="size-5" />
        <Swap value={status}>{TEXT[status]}</Swap>
      </p>
    </div>
  );
}
