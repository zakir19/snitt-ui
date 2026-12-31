import { InfiniteScroll } from '@snitt-ui/react/infinite-scroll';
import { useState } from 'react';

const names = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sjöberg', 'Omar Nilsson', 'Sara Holm', 'Liv Åberg', 'Karim Öz'];

export default function InfiniteScrollButton() {
  const [count, setCount] = useState(3);
  return (
    <InfiniteScroll
      auto={false}
      hasMore={count < names.length}
      onLoadMore={() =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            setCount((now) => now + 3);
            resolve();
          }, 600);
        })
      }
      labels={{ more: 'Show more reviews', end: 'All reviews shown' }}
    >
      <ul className="flex flex-col gap-2">
        {names.slice(0, count).map((name) => (
          <li key={name} className="rounded-xl bg-card p-4 text-sm text-card-foreground">
            <p className="font-medium">{name}</p>
            <p className="text-muted-foreground">Warm and light. Held up well on the trip to Abisko.</p>
          </li>
        ))}
      </ul>
    </InfiniteScroll>
  );
}
