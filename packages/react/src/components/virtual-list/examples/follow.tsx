import { Button } from '@snitt-ui/react/button';
import { VirtualList } from '@snitt-ui/react/virtual-list';
import { useState } from 'react';

const events = [
  'Order packed by Aksel Berg',
  'Return received and checked. The zip on the shell jacket is stuck, so it goes to repair.',
  'Stock of merino socks is low',
  'Maja Lindqvist changed the delivery address',
  'Invoice paid',
];

const line = (id: number) => ({ id, time: `${String(8 + Math.floor(id / 12)).padStart(2, '0')}:${String((id * 5) % 60).padStart(2, '0')}`, text: events[id % events.length]! });

export default function VirtualListFollow() {
  const [log, setLog] = useState(() => Array.from({ length: 60 }, (_, index) => line(index)));
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <VirtualList aria-label="Shop activity" items={log} getKey={(entry) => entry.id} follow className="h-72">
        {(entry) => (
          <div className="flex gap-3 px-3 py-2">
            <time className="shrink-0 text-muted-foreground tabular-nums">{entry.time}</time>
            <p>{entry.text}</p>
          </div>
        )}
      </VirtualList>
      <Button variant="outline" size="sm" onClick={() => setLog((now) => [...now, line(now.length)])}>
        Add an event
      </Button>
    </div>
  );
}
