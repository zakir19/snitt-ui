import { LockIcon, StoreIcon, TruckIcon } from 'lucide-react';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Theme } from '@snitt-ui/react/theme-provider';

export type Part = 'name' | 'look' | 'product' | 'delivery';

export interface Shop {
  name: string;
  address: string;
  brand: string;
  front: 'one' | 'grid';
  product: string;
  price: string;
  delivery: string[];
}

const DELIVERY_NAMES: Record<string, string> = { home: 'Home delivery', locker: 'Parcel locker', collect: 'Collect in the shop' };

/** One part of the storefront. The one being worked on comes loose from the block. */
const piece = [
  'bg-card px-4 py-3 text-card-foreground transition-colors',
  '[transition:border-radius_var(--spring-loose),scale_var(--spring-loose),box-shadow_200ms_ease,background-color_200ms_ease] motion-reduce:transition-none',
  'data-selected:sn-loose data-selected:relative data-selected:z-10 data-selected:scale-[1.022] data-selected:shadow-lg motion-reduce:data-selected:scale-100',
  // Forced colours paint a loose part with the selection colour. Here an edge is enough.
  'border border-transparent forced-colors:data-selected:border-[Highlight] forced-colors:data-selected:bg-[Canvas]! forced-colors:data-selected:text-[CanvasText]!',
].join(' ');

function Jacket({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M46 14c4 7 24 7 28 0l20 9c6 3 9 8 10 15l8 52-17 4-6-36v48H31V58l-6 36-17-4 8-52c1-7 4-12 10-15z"
      />
      <path d="M60 22v84M39 76l12-5M81 76l-12-5" fill="none" stroke="var(--card)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function ShopPreview({ shop, editing, open }: { shop: Shop; editing: Part | null; open: boolean }) {
  const chips = useListMotion<HTMLUListElement>({ spring: 'move' });
  const selected = (part: Part): '' | undefined => (editing === part ? '' : undefined);
  const name = shop.name.trim();
  const product = shop.product.trim();
  const buy = <span className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">Add to basket</span>;

  return (
    <Theme brand={shop.brand} className="min-w-0">
      {/* The page behind the shop, so its cuts can be seen. */}
      <div className="sn-cut-y sn-split-y [--cut:6px]">
        <div data-selected={selected('name')} className={`${piece} flex items-center justify-between gap-3 rounded-t-2xl`}>
          <p dir="ltr" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            <LockIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{shop.address || 'your-shop'}.example</span>
          </p>
          <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium">
            <span aria-hidden="true" className={`size-2 rounded-full ${open ? 'bg-success' : 'bg-input'}`} />
            {open ? 'Open' : 'Not open yet'}
          </span>
        </div>

        <div data-selected={selected('look')} className={piece}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className={`min-w-0 text-xl font-semibold tracking-tight wrap-anywhere ${name ? 'text-primary-ink' : 'text-muted-foreground'}`}>
              {name || 'Your shop name'}
            </p>
            <p className="text-sm text-muted-foreground">Jackets&ensp;Trousers&ensp;Repairs</p>
          </div>
        </div>

        <div data-selected={selected('product')} className={`${piece} p-0!`}>
          <AutoHeight>
            <div className="p-3">
              {shop.front === 'one' ? (
                <div className="grid gap-3">
                  <div className="grid place-items-center rounded-xl bg-primary py-6 text-primary-foreground">
                    <Jacket className="size-36" />
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3 px-1">
                    <div className="min-w-0">
                      <p className={`font-medium wrap-anywhere ${product ? '' : 'text-muted-foreground'}`}>{product || 'Your first product'}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">{shop.price || 'No price yet'}</p>
                    </div>
                    {buy}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((index) => (
                    <div key={index} className="min-w-0">
                      <div
                        className={`grid aspect-square place-items-center rounded-xl ${index === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-input'}`}
                      >
                        <Jacket className="size-3/5" />
                      </div>
                      {index === 0 ? (
                        <>
                          <p className={`mt-2 truncate text-sm font-medium ${product ? '' : 'text-muted-foreground'}`}>{product || 'Your product'}</p>
                          <p className="truncate text-sm text-muted-foreground tabular-nums">{shop.price || 'No price yet'}</p>
                        </>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AutoHeight>
        </div>

        <div data-selected={selected('delivery')} className={`${piece} flex items-start gap-2.5 rounded-b-2xl`}>
          {shop.delivery.length ? (
            <TruckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : (
            <StoreIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          )}
          <div className="min-w-0 text-sm">
            {shop.delivery.length ? null : <p className="text-muted-foreground">No way to get an order yet</p>}
            <ul ref={chips} className="relative flex flex-wrap gap-x-3 gap-y-1">
              {shop.delivery.map((way) => (
                <li key={way} className="font-medium">
                  {DELIVERY_NAMES[way]}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Theme>
  );
}
