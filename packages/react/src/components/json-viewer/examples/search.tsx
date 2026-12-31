import { JsonViewer, JsonViewerFold, JsonViewerSearch } from '@snitt-ui/react/json-viewer';

const staff = {
  shop: 'Nordlund & Co',
  team: [
    { name: 'Maja Lindqvist', role: 'Owner', city: 'Malmö', scopes: ['orders', 'refunds', 'staff'] },
    { name: 'Aksel Berg', role: 'Warehouse', city: 'Lund', scopes: ['stock', 'orders'] },
    { name: 'Noor Haddad', role: 'Support', city: 'Malmö', scopes: ['orders', 'refunds'] },
    { name: 'Jonas Ek', role: 'Buyer', city: 'Umeå', scopes: ['stock'] },
  ],
  updated: '2026-06-10T08:30:00Z',
};

export default function JsonViewerWithSearch() {
  return (
    <JsonViewer data={staff} aria-label="Staff settings" defaultExpandedDepth={2}>
      <JsonViewerSearch />
      <JsonViewerFold />
    </JsonViewer>
  );
}
