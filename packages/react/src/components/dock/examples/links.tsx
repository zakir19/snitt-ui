import { Dock, DockItem } from '@snitt-ui/react/dock';
import { HouseIcon, MapPinIcon, PhoneIcon, ShoppingBagIcon } from 'lucide-react';

const places = [
  { name: 'Home', href: '#home', icon: HouseIcon },
  { name: 'Shop', href: '#shop', icon: ShoppingBagIcon },
  { name: 'Stores', href: '#stores', icon: MapPinIcon },
  { name: 'Contact', href: '#contact', icon: PhoneIcon },
];

export default function DockLinks() {
  return (
    <nav aria-label="Site" className="flex h-44 flex-col justify-end p-3">
      <Dock aria-label="Sections" magnification={1.35}>
        {places.map(({ name, href, icon: Icon }) => (
          <DockItem key={name} label={name} href={href} isActive={name === 'Shop'}>
            <Icon aria-hidden="true" />
          </DockItem>
        ))}
      </Dock>
    </nav>
  );
}
