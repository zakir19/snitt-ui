import { InfiniteScroll } from '@snitt-ui/react/infinite-scroll';
import { useState } from 'react';

const things = ['Shell jacket', 'Wool base layer', 'Hiking trousers', 'Down vest', 'Merino socks', 'Trail shoes'];
const batch = (from: number) => Array.from({ length: 8 }, (_, index) => ({ number: from + index, name: things[(from + index) % things.length]! }));

export default function InfiniteScrollBasic() {
  const [products, setProducts] = useState(() => batch(0));

  // Stands in for a request to your server.
  const loadMore = () =>
    new Promise<void>((resolve) => {
      setTimeout(() => {
        setProducts((now) => [...now, ...batch(now.length)]);
        resolve();
      }, 700);
    });

  return (
    <div role="region" aria-label="Products" tabIndex={0} className="sn-focus h-80 w-full overflow-y-auto rounded-lg">
      <InfiniteScroll hasMore={products.length < 40} onLoadMore={loadMore} margin={80}>
        <ul className="sn-cut-y">
          {products.map((product) => (
            <li key={product.number} className="flex justify-between gap-3 rounded-lg bg-block px-3.5 py-3 text-sm">
              <span className="min-w-0 truncate">{product.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">No. {product.number + 1}</span>
            </li>
          ))}
        </ul>
      </InfiniteScroll>
    </div>
  );
}
