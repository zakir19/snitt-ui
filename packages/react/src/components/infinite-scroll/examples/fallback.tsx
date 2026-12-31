import { InfiniteScroll } from '@snitt-ui/react/infinite-scroll';
import { Skeleton } from '@snitt-ui/react/skeleton';
import { useState } from 'react';

const staff = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sjöberg', 'Omar Nilsson'];

export default function InfiniteScrollFallback() {
  const [count, setCount] = useState(2);
  return (
    <InfiniteScroll
      auto={false}
      hasMore={count < staff.length}
      onLoadMore={() =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            setCount((now) => now + 2);
            resolve();
          }, 900);
        })
      }
      fallback={
        <div className="flex flex-col gap-2 pt-2">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
        </div>
      }
    >
      <ul className="flex flex-col gap-2">
        {staff.slice(0, count).map((name) => (
          <li key={name} className="flex h-11 items-center rounded-md bg-card px-4 text-sm text-card-foreground">
            {name}
          </li>
        ))}
      </ul>
    </InfiniteScroll>
  );
}
