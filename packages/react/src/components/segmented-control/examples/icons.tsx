import { LayoutGridIcon, ListIcon, TableIcon } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

export default function SegmentedControlIcons() {
  return (
    <SegmentedControl defaultValue="grid" aria-label="Product layout">
      <SegmentedControlItem value="grid" aria-label="Grid">
        <LayoutGridIcon aria-hidden="true" />
      </SegmentedControlItem>
      <SegmentedControlItem value="list" aria-label="List">
        <ListIcon aria-hidden="true" />
      </SegmentedControlItem>
      <SegmentedControlItem value="table" aria-label="Table">
        <TableIcon aria-hidden="true" />
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
