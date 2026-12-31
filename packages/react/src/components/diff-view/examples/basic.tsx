import { DiffView } from '@snitt-ui/react/diff-view';

const before = `export function shippingFor(order: Order) {
  if (order.total > 500) {
    return 0;
  }
  return 49;
}
`;

const after = `export function shippingFor(order: Order) {
  if (order.total >= 600 || order.customer.isMember) {
    return 0;
  }
  return 59;
}
`;

export default function DiffViewBasic() {
  return <DiffView className="max-w-2xl" filename="shipping.ts" original={before} modified={after} />;
}
