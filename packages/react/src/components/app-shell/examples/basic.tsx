import { AppShell, AppShellAside, AppShellFooter, AppShellHeader, AppShellMain, AppShellSidebar, AppShellTrigger } from '@snitt-ui/react/app-shell';
import { Button } from '@snitt-ui/react/button';
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@snitt-ui/react/sidebar';
import { ChartColumnIcon, HouseIcon, InboxIcon, MountainIcon, SettingsIcon, ShirtIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';

const pages = [
  { name: 'Home', icon: HouseIcon },
  { name: 'Orders', icon: InboxIcon },
  { name: 'Products', icon: ShirtIcon },
  { name: 'Customers', icon: UsersIcon },
  { name: 'Reports', icon: ChartColumnIcon },
];

const orders = [
  ['1042', 'Maja Lindqvist', 'Shell jacket'],
  ['1041', 'Aksel Berg', 'Hiking trousers'],
  ['1040', 'Noor Haddad', 'Wool base layer'],
  ['1039', 'Jonas Ek', 'Day pack'],
  ['1038', 'Maja Lindqvist', 'Rain cape'],
  ['1037', 'Noor Haddad', 'Down parka'],
  ['1036', 'Aksel Berg', 'Shell jacket'],
];

export default function AppShellBasic() {
  const [page, setPage] = useState('Orders');

  return (
    <AppShell className="h-136">
      <AppShellHeader>
        <AppShellTrigger />
        <MountainIcon aria-hidden="true" className="size-4 shrink-0" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">Nordlund &amp; Co</p>
        <Button size="sm">New order</Button>
        <AppShellTrigger panel="aside" />
      </AppShellHeader>
      <AppShellSidebar>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Shop</SidebarGroupLabel>
            <SidebarMenu>
              {pages.map(({ name, icon: Icon }) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton isActive={page === name} onClick={() => setPage(name)}>
                    <Icon aria-hidden="true" /> {name}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup className="mt-auto pb-2">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={page === 'Settings'} onClick={() => setPage('Settings')}>
                  <SettingsIcon aria-hidden="true" /> Settings
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </AppShellSidebar>
      {/* A whole app keeps the default main element. This one sits inside another page. */}
      <AppShellMain render={<div />}>
        <div className="p-4">
          <h2 className="mb-3 text-base font-semibold">{page}</h2>
          <ul className="grid gap-[2px] overflow-clip rounded-lg">
            {orders.map(([number, name, item]) => (
              <li key={number} className="flex items-center gap-3 rounded-cut bg-block px-3 py-2.5 text-sm">
                <span className="tabular-nums">{number}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                <span className="truncate text-muted-foreground max-sm:hidden">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </AppShellMain>
      <AppShellAside>
        <div className="grid gap-4 p-4 text-sm">
          <h3 className="font-semibold">Order 1042</h3>
          <dl className="grid gap-3">
            <div>
              <dt className="text-muted-foreground">Customer</dt>
              <dd className="wrap-anywhere">maja.lindqvist@post.example</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Ships to</dt>
              <dd>Sveavägen 14, Stockholm</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Total</dt>
              <dd>2 495 kr</dd>
            </div>
          </dl>
        </div>
      </AppShellAside>
      <AppShellFooter>
        <span className="truncate">All changes saved</span>
        <span className="ms-auto truncate">Stockholm warehouse</span>
      </AppShellFooter>
    </AppShell>
  );
}
