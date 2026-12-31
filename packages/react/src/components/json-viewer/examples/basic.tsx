import { JsonViewer } from '@snitt-ui/react/json-viewer';

const order = {
  id: 1042,
  status: 'paid',
  total: 2498,
  customer: { name: 'Maja Lindqvist', email: 'maja@post.example', member: true },
  lines: [
    { sku: 'NL-JKT-07', title: 'Shell jacket', quantity: 1, price: 1899 },
    { sku: 'NL-SCK-02', title: 'Wool socks', quantity: 3, price: 199.67 },
  ],
  note: null,
};

export default function JsonViewerBasic() {
  return <JsonViewer data={order} name="order" aria-label="Order 1042" defaultExpandedDepth={2} />;
}
