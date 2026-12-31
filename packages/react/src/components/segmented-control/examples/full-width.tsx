import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

export default function SegmentedControlFullWidth() {
  return (
    <div className="w-full max-w-md">
      <SegmentedControl defaultValue="open" aria-label="Orders to show" className="w-full">
        <SegmentedControlItem value="open">Open</SegmentedControlItem>
        <SegmentedControlItem value="shipped">Shipped</SegmentedControlItem>
        <SegmentedControlItem value="returned" disabled>
          Returned
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}
