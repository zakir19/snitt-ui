import { TabBar, TabBarItem } from '@snitt-ui/react/tab-bar';
import { ChartColumnIcon, PackageIcon, ScanBarcodeIcon, SettingsIcon, TruckIcon } from 'lucide-react';
import { useState, type MouseEvent } from 'react';

const places = [
  { value: 'pick', name: 'Picking', icon: PackageIcon },
  { value: 'scan', name: 'Scan', icon: ScanBarcodeIcon },
  { value: 'ship', name: 'Shipments', icon: TruckIcon, badge: 128 },
  { value: 'stats', name: 'Reports', icon: ChartColumnIcon },
  { value: 'settings', name: 'Settings', icon: SettingsIcon },
];

export default function TabBarLinks() {
  // With a router, read this from the address instead.
  const [path, setPath] = useState('ship');
  return (
    <TabBar value={path} onValueChange={setPath} aria-label="Warehouse" className="mx-auto max-w-sm">
      {places.map(({ value, name, icon: Icon, badge }) => (
        <TabBarItem
          key={value}
          value={value}
          href={`#${value}`}
          icon={<Icon aria-hidden="true" />}
          badge={badge}
          onClick={(event: MouseEvent) => event.preventDefault()}
        >
          {name}
        </TabBarItem>
      ))}
    </TabBar>
  );
}
