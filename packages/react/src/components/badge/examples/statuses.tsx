import { Badge, BadgeDot } from '@snitt-ui/react/badge';
import { CheckIcon, ClockIcon } from 'lucide-react';

export default function BadgeStatuses() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="success">
        <BadgeDot />
        Delivered
      </Badge>
      <Badge tone="info">
        <BadgeDot />
        In transit
      </Badge>
      <Badge tone="warning">
        <ClockIcon />
        Waiting for payment
      </Badge>
      <Badge tone="destructive">
        <BadgeDot />
        Returned
      </Badge>
      <Badge>
        <CheckIcon />
        Archived
      </Badge>
    </div>
  );
}
