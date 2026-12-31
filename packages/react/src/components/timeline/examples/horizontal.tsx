import { Timeline, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from '@snitt-ui/react/timeline';
import { CheckIcon } from 'lucide-react';

export default function TimelineHorizontal() {
  return (
    <Timeline orientation="horizontal" aria-label="Return 882" className="max-w-2xl">
      <TimelineItem>
        <TimelineMarker tone="primary">
          <CheckIcon />
        </TimelineMarker>
        <TimelineTitle>Return asked for</TimelineTitle>
        <TimelineTime dateTime="2026-06-02" />
      </TimelineItem>
      <TimelineItem>
        <TimelineMarker tone="primary">
          <CheckIcon />
        </TimelineMarker>
        <TimelineTitle>Parcel received</TimelineTitle>
        <TimelineTime dateTime="2026-06-05" />
      </TimelineItem>
      <TimelineItem>
        <TimelineMarker />
        <TimelineTitle>Refund expected</TimelineTitle>
        <TimelineTime dateTime="2026-06-09" />
      </TimelineItem>
    </Timeline>
  );
}
