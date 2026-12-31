import { TabBar, TabBarItem } from '@snitt-ui/react/tab-bar';
import { HouseIcon, InboxIcon, ShirtIcon, UserIcon } from 'lucide-react';
import { useState } from 'react';

const screens: Record<string, string> = {
  home: 'Sales today: 14 orders.',
  orders: 'Three orders are waiting to be packed.',
  products: 'The shell jacket is running low.',
  profile: 'Signed in as Noor Haddad.',
};

export default function TabBarBasic() {
  const [tab, setTab] = useState('orders');
  return (
    <div className="mx-auto flex h-72 w-full max-w-sm flex-col rounded-xl bg-background">
      <p className="flex-1 p-4 text-sm">{screens[tab]}</p>
      <TabBar value={tab} onValueChange={setTab}>
        <TabBarItem value="home" icon={<HouseIcon aria-hidden="true" />}>
          Home
        </TabBarItem>
        <TabBarItem value="orders" icon={<InboxIcon aria-hidden="true" />} badge={3}>
          Orders
        </TabBarItem>
        <TabBarItem value="products" icon={<ShirtIcon aria-hidden="true" />}>
          Products
        </TabBarItem>
        <TabBarItem value="profile" icon={<UserIcon aria-hidden="true" />}>
          Profile
        </TabBarItem>
      </TabBar>
    </div>
  );
}
