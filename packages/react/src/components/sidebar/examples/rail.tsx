import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@snitt-ui/react/sidebar';
import { ArchiveIcon, FileTextIcon, InboxIcon, TruckIcon } from 'lucide-react';
import { useState } from 'react';

export default function SidebarRail() {
  const [page, setPage] = useState('To pack');
  const go = (name: string) => ({ isActive: page === name, onClick: () => setPage(name) });

  return (
    // On the server, pass the value of the cookie to `defaultOpen`.
    <SidebarProvider
      cookieName="warehouse-sidebar"
      defaultOpen={false}
      shortcut={null}
      className="min-h-0 overflow-hidden rounded-xl [--sidebar-height:20rem]"
    >
      <Sidebar>
        <SidebarContent aria-label="Warehouse">
          <SidebarGroup>
            <SidebarGroupLabel>Warehouse</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('To pack')}>
                  <InboxIcon aria-hidden="true" /> To pack
                </SidebarMenuButton>
                <SidebarMenuBadge>4</SidebarMenuBadge>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Shipments')}>
                  <TruckIcon aria-hidden="true" /> Shipments
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Invoices')}>
                  <FileTextIcon aria-hidden="true" /> Invoices and credit notes from suppliers
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton {...go('Returns')}>
                  <ArchiveIcon aria-hidden="true" /> Returns
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      {/* A whole app keeps the default main element. This one sits inside another page. */}
      <SidebarInset render={<div />}>
        <div className="flex items-center gap-2 p-3">
          <SidebarTrigger />
          <h2 className="text-base font-semibold">{page}</h2>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
