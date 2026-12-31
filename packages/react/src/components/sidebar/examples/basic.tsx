import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarMenuSubTrigger,
  SidebarProvider,
  SidebarTrigger,
} from '@snitt-ui/react/sidebar';
import { ChartColumnIcon, HouseIcon, InboxIcon, MountainIcon, SettingsIcon, ShirtIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';

const categories = ['Jackets', 'Trousers', 'Base layers'];

export default function SidebarBasic() {
  const [page, setPage] = useState('Orders');
  const go = (name: string) => ({ isActive: page === name, onClick: () => setPage(name) });

  return (
    <SidebarProvider className="min-h-0 overflow-hidden rounded-xl [--sidebar-height:32rem]">
      <Sidebar>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" tooltip="Nordlund & Co" onClick={() => setPage('Home')}>
                <span className="grid size-7.5 shrink-0 place-items-center rounded-lg bg-foreground text-background">
                  <MountainIcon aria-hidden="true" />
                </span>
                <span>Nordlund &amp; Co</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Home')}>
                  <HouseIcon aria-hidden="true" /> Home
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Orders')}>
                  <InboxIcon aria-hidden="true" /> Orders
                </SidebarMenuButton>
                <SidebarMenuBadge>12</SidebarMenuBadge>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuSubTrigger>
                  <ShirtIcon aria-hidden="true" /> Products
                </SidebarMenuSubTrigger>
                <SidebarMenuSub>
                  {categories.map((name) => (
                    <SidebarMenuSubItem key={name}>
                      <SidebarMenuSubButton
                        href={`#${name.toLowerCase().replace(' ', '-')}`}
                        isActive={page === name}
                        onClick={(event) => {
                          event.preventDefault();
                          setPage(name);
                        }}
                      >
                        {name}
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ))}
                </SidebarMenuSub>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Business</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Customers')}>
                  <UsersIcon aria-hidden="true" /> Customers
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Reports')}>
                  <ChartColumnIcon aria-hidden="true" /> Reports
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton {...go('Settings')}>
                <SettingsIcon aria-hidden="true" /> Settings
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      {/* A whole app keeps the default main element. This one sits inside another page. */}
      <SidebarInset render={<div />}>
        <div className="flex items-center gap-2 p-3">
          <SidebarTrigger />
          <h2 className="truncate text-base font-semibold">{page}</h2>
        </div>
        <p className="px-4 pb-4 text-sm text-muted-foreground">Order 1042 from Maja Lindqvist is ready to pack.</p>
      </SidebarInset>
    </SidebarProvider>
  );
}
