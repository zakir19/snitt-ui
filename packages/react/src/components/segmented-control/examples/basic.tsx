import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

export default function SegmentedControlBasic() {
  return (
    <SegmentedControl defaultValue="week" aria-label="Sales period">
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
      <SegmentedControlItem value="year">Year</SegmentedControlItem>
    </SegmentedControl>
  );
}
