import { Dock, DockItem, DockSeparator } from '@snitt-ui/react/dock';
import { ChartColumnIcon, InboxIcon, MailIcon, SettingsIcon, ShirtIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';

const apps = [
  { name: 'Orders', icon: InboxIcon },
  { name: 'Products', icon: ShirtIcon },
  { name: 'Customers', icon: UsersIcon },
  { name: 'Mail', icon: MailIcon },
  { name: 'Reports', icon: ChartColumnIcon },
];

export default function DockBasic() {
  const [current, setCurrent] = useState('Orders');

  return (
    <div className="flex h-56 flex-col justify-end rounded-xl bg-background p-3">
      <Dock aria-label="Apps">
        {apps.map(({ name, icon: Icon }) => (
          <DockItem
            key={name}
            label={name}
            isActive={name === current}
            isRunning={name === 'Orders' || name === 'Mail'}
            onClick={() => setCurrent(name)}
          >
            <Icon aria-hidden="true" />
          </DockItem>
        ))}
        <DockSeparator />
        <DockItem label="Settings" isActive={current === 'Settings'} onClick={() => setCurrent('Settings')}>
          <SettingsIcon aria-hidden="true" />
        </DockItem>
      </Dock>
    </div>
  );
}
