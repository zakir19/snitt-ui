import { VirtualList } from '@snitt-ui/react/virtual-list';

const first = ['Maja', 'Aksel', 'Noor', 'Jonas', 'Elin', 'Omar', 'Sara', 'Liv'];
const last = ['Lindqvist', 'Berg', 'Haddad', 'Ek', 'Sjöberg', 'Nilsson', 'Holm'];

const customers = Array.from({ length: 10_000 }, (_, index) => {
  const name = `${first[index % first.length]} ${last[(index * 3) % last.length]}`;
  return {
    id: index + 1,
    name,
    email: `customer${index + 1}@post.example`,
    orders: (index * 7) % 23,
  };
});

export default function VirtualListBasic() {
  return (
    <VirtualList aria-label="Customers" items={customers} getKey={(customer) => customer.id} itemSize={56} className="h-80">
      {(customer) => (
        <div className="flex h-[calc(100%-2px)] items-center justify-between gap-3 rounded-cut bg-block px-3.5">
          <div className="min-w-0">
            <p className="truncate font-medium">{customer.name}</p>
            <p className="truncate text-muted-foreground">{customer.email}</p>
          </div>
          <p className="shrink-0 text-muted-foreground tabular-nums">{customer.orders} orders</p>
        </div>
      )}
    </VirtualList>
  );
}
