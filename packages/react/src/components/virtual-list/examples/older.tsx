import { VirtualList } from '@snitt-ui/react/virtual-list';
import { useCallback, useEffect, useState } from 'react';

const notes = ['Counted the winter range', 'Ordered more ski wax', 'Moved the down vests to the front', 'Sent the catalogue to print'];
const note = (number: number) => ({ number, text: notes[number % notes.length]! });
const page = (from: number) => Array.from({ length: 20 }, (_, index) => note(from + index));

export default function VirtualListOlder() {
  const [items, setItems] = useState(() => page(80));
  const [loading, setLoading] = useState(false);
  const oldest = items[0]!.number;
  const loadOlder = useCallback(() => {
    if (oldest > 0) setLoading(true);
  }, [oldest]);

  // Stands in for a request to your server.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setItems((now) => [...page(Math.max(0, now[0]!.number - 20)), ...now]);
      setLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="flex w-full flex-col gap-2">
      <p className="text-sm text-muted-foreground">{loading ? 'Loading older notes' : oldest === 0 ? 'This is the first note.' : 'Scroll up for older notes.'}</p>
      <VirtualList aria-label="Shop diary" items={items} getKey={(item) => item.number} follow onStartReached={loadOlder} itemSize={40} className="h-72">
        {(item) => (
          <div className="flex h-full items-center gap-3 px-3">
            <span className="w-8 shrink-0 text-end text-muted-foreground tabular-nums">{item.number + 1}</span>
            <span className="truncate">{item.text}</span>
          </div>
        )}
      </VirtualList>
    </div>
  );
}
