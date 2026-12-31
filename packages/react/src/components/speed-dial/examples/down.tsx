import { MailIcon, PhoneIcon, ShareIcon } from 'lucide-react';
import { SpeedDial, SpeedDialContent, SpeedDialItem, SpeedDialTrigger } from '@snitt-ui/react/speed-dial';
import { useState } from 'react';

export default function SpeedDialDown() {
  const [sent, setSent] = useState('');

  return (
    <div className="flex h-56 w-full max-w-sm items-start justify-between gap-3">
      <p role="status" className="text-sm text-muted-foreground">
        {sent}
      </p>
      <SpeedDial>
        <SpeedDialTrigger aria-label="Contact Aksel Berg">
          <ShareIcon aria-hidden="true" />
        </SpeedDialTrigger>
        <SpeedDialContent side="bottom">
          <SpeedDialItem icon={<MailIcon />} onClick={() => setSent('Email to Aksel Berg started.')}>
            Send email
          </SpeedDialItem>
          <SpeedDialItem icon={<PhoneIcon />} disabled>
            Call
          </SpeedDialItem>
        </SpeedDialContent>
      </SpeedDial>
    </div>
  );
}
