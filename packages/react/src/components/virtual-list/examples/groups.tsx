import { VirtualList } from '@snitt-ui/react/virtual-list';

const months = ['December 2026', 'November 2026', 'October 2026', 'September 2026'];
const things = ['Shell jacket', 'Wool base layer', 'Hiking trousers', 'Down vest', 'Merino socks', 'Trail shoes'];

const orders = months.flatMap((month, at) =>
  Array.from({ length: 30 }, (_, index) => ({
    id: `NL-${2400 - at * 30 - index}`,
    month,
    product: things[(index * 5 + at) % things.length]!,
    total: 199 + ((index * 431 + at * 97) % 2600),
  })),
);

export default function VirtualListGroups() {
  return (
    <VirtualList
      aria-label="Orders by month"
      items={orders}
      getKey={(order) => order.id}
      groupBy={(order) => order.month}
      itemSize={44}
      className="h-80"
    >
      {(order) => (
        <div className="flex h-full items-center gap-3 px-3">
          <span className="w-20 shrink-0 font-medium tabular-nums">{order.id}</span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{order.product}</span>
          <span className="shrink-0 tabular-nums">{order.total} kr</span>
        </div>
      )}
    </VirtualList>
  );
}
