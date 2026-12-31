import { JsonViewer, JsonViewerSearch } from '@snitt-ui/react/json-viewer';

const colours = ['moss', 'slate', 'rust', 'snow'];
const catalogue = {
  products: Array.from({ length: 2400 }, (_, index) => ({
    sku: `NL-${String(index + 1).padStart(4, '0')}`,
    colour: colours[index % colours.length],
    stock: (index * 37) % 90,
  })),
};

export default function JsonViewerLarge() {
  return (
    <JsonViewer data={catalogue} name="catalogue" aria-label="Product catalogue" defaultExpandedDepth={2}>
      <JsonViewerSearch />
    </JsonViewer>
  );
}
