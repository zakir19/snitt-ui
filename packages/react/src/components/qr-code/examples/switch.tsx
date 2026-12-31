import { QRCode } from '@snitt-ui/react/qr-code';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { useState } from 'react';

const links = {
  shop: { name: 'Shop', path: '' },
  care: { name: 'Care guide', path: '/care' },
  returns: { name: 'Returns', path: '/returns' },
};

export default function QRCodeSwitch() {
  const [picked, setPicked] = useState<keyof typeof links>('shop');
  const { name, path } = links[picked];

  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl
        aria-label="Code on the hang tag"
        size="sm"
        value={picked}
        onValueChange={(next) => setPicked(next as keyof typeof links)}
      >
        {Object.entries(links).map(([key, link]) => (
          <SegmentedControlItem key={key} value={key}>
            {link.name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <QRCode value={`https://nordlund.example${path}`} label={`${name} on nordlund.example`}>
        <p className="text-sm text-muted-foreground">nordlund.example{path}</p>
      </QRCode>
    </div>
  );
}
