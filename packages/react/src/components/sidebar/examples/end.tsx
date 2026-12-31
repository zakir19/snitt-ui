import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@snitt-ui/react/sidebar';
import { useState } from 'react';

const orders = ['Order 1042, Maja Lindqvist', 'Order 1041, Aksel Berg', 'Order 1040, Noor Haddad'];

export default function SidebarEnd() {
  const [current, setCurrent] = useState(orders[0]);
  return (
    <SidebarProvider shortcut={null} className="min-h-0 overflow-hidden rounded-xl [--sidebar-height:18rem]">
      {/* A whole app keeps the default main element. This one sits inside another page. */}
      <SidebarInset render={<div />}>
        <div className="flex items-center justify-between gap-2 p-3">
          <h2 className="min-w-0 truncate text-base font-semibold">{current}</h2>
          <SidebarTrigger />
        </div>
      </SidebarInset>
      <Sidebar side="inline-end" collapsible="offcanvas">
        <SidebarContent aria-label="Recent orders">
          <SidebarGroup>
            <SidebarGroupLabel>Recent orders</SidebarGroupLabel>
            <SidebarMenu>
              {orders.map((order) => (
                <SidebarMenuItem key={order}>
                  <SidebarMenuButton isActive={order === current} onClick={() => setCurrent(order)}>
                    <span>{order}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}
