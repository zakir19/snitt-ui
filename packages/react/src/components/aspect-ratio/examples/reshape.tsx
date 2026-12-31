import { AspectRatio } from '@snitt-ui/react/aspect-ratio';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { useState } from 'react';

const ratios = { Square: 1, Portrait: 4 / 5, Wide: 16 / 9 };

export default function AspectRatioReshape() {
  const [crop, setCrop] = useState<keyof typeof ratios>('Square');
  return (
    <div className="flex w-full max-w-60 flex-col items-center gap-3">
      <SegmentedControl
        aria-label="Crop"
        value={crop}
        onValueChange={(next) => setCrop(next as keyof typeof ratios)}
      >
        {Object.keys(ratios).map((name) => (
          <SegmentedControlItem key={name} value={name}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <AspectRatio ratio={ratios[crop]}>
        <div className="grid place-items-center rounded-lg bg-block text-sm text-secondary-foreground">{crop}</div>
      </AspectRatio>
    </div>
  );
}
