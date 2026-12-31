import { SegmentedControl, SegmentedControlItem, type SegmentedControlSize } from '@snitt-ui/react/segmented-control';

const sizes: SegmentedControlSize[] = ['sm', 'default', 'lg'];

export default function SegmentedControlSizes() {
  return (
    <div className="grid justify-items-start gap-3">
      {sizes.map((size) => (
        <SegmentedControl key={size} size={size} defaultValue="sek" aria-label={`Currency, ${size}`}>
          <SegmentedControlItem value="sek">SEK</SegmentedControlItem>
          <SegmentedControlItem value="eur">EUR</SegmentedControlItem>
        </SegmentedControl>
      ))}
    </div>
  );
}
