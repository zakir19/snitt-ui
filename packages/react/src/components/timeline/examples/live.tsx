import { Button } from '@snitt-ui/react/button';
import { Timeline, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from '@snitt-ui/react/timeline';
import { useState } from 'react';

const updates = ['Left the warehouse in Lund', 'Arrived in Malmö', 'Out for delivery', 'Delivered to Maja Lindqvist'];

export default function TimelineLive() {
  const [count, setCount] = useState(2);
  const shown = updates.slice(0, count).map((title, index) => ({ title, hour: 9 + index })).reverse();
  return (
    <div className="grid w-full max-w-sm justify-items-start gap-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setCount((current) => (current === updates.length ? 1 : current + 1))}
      >
        {count === updates.length ? 'Start over' : 'Next update'}
      </Button>
      <Timeline aria-label="Parcel tracking">
        {shown.map(({ title, hour }) => (
          <TimelineItem key={title}>
            <TimelineMarker />
            <TimelineTitle>{title}</TimelineTitle>
            <TimelineTime dateTime={`2026-06-12T${String(hour).padStart(2, '0')}:15`} />
          </TimelineItem>
        ))}
      </Timeline>
    </div>
  );
}
