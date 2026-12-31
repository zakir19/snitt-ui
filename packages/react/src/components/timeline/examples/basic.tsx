import {
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@snitt-ui/react/timeline';
import { CreditCardIcon, PackageIcon, TruckIcon } from 'lucide-react';

export default function TimelineBasic() {
  return (
    <Timeline aria-label="History of order 10482" className="max-w-md">
      <TimelineItem>
        <TimelineMarker tone="primary">
          <TruckIcon />
        </TimelineMarker>
        <TimelineTitle>Sent with PostNord</TimelineTitle>
        <TimelineTime dateTime="2026-06-11T15:40" />
        <TimelineContent>Parcel 00370712345 is on its way to the service point in Malmö.</TimelineContent>
      </TimelineItem>
      <TimelineItem>
        <TimelineMarker>
          <PackageIcon />
        </TimelineMarker>
        <TimelineTitle>Packed by Jonas Ek</TimelineTitle>
        <TimelineTime dateTime="2026-06-11T09:05" />
      </TimelineItem>
      <TimelineItem>
        <TimelineMarker tone="success">
          <CreditCardIcon />
        </TimelineMarker>
        <TimelineTitle>Payment received</TimelineTitle>
        <TimelineTime dateTime="2026-06-10T18:22" />
        <TimelineContent>1 249 kr by card.</TimelineContent>
      </TimelineItem>
    </Timeline>
  );
}
