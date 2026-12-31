import { InfiniteScroll } from '@snitt-ui/react/infinite-scroll';
import { useRef, useState } from 'react';

export default function InfiniteScrollError() {
  const [count, setCount] = useState(3);
  const tries = useRef(0);

  // Fails the first time, as a poor connection would.
  const loadMore = () =>
    new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        if (tries.current++ === 0) return reject(new Error('offline'));
        setCount((now) => now + 3);
        resolve();
      }, 600);
    });

  return (
    <InfiniteScroll auto={false} hasMore={count < 9} onLoadMore={loadMore} labels={{ error: 'Could not load more invoices. Check your connection.' }}>
      <ul className="sn-cut-y">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="flex justify-between gap-3 rounded-lg bg-block px-3.5 py-3 text-sm">
            <span>Invoice INV-{1042 + index}</span>
            <span className="text-muted-foreground tabular-nums">{450 + index * 120} kr</span>
          </li>
        ))}
      </ul>
    </InfiniteScroll>
  );
}
