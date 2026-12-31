'use client';

import { HouseIcon, InboxIcon, MountainIcon, PackageCheckIcon, PlusIcon, RefreshCwIcon, ShirtIcon, TruckIcon, UsersIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionBarButton } from '@snitt-ui/react/action-bar';
import { AppShell, AppShellAside, AppShellHeader, AppShellMain, AppShellSidebar, AppShellTrigger } from '@snitt-ui/react/app-shell';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { DataGrid, dataGridColumns, type DataGridState } from '@snitt-ui/react/data-grid';
import { Dialog, DialogContent, DialogTrigger } from '@snitt-ui/react/dialog';
import { Drawer, DrawerContent, DrawerTitle } from '@snitt-ui/react/drawer';
import { Empty, EmptyArt, EmptyDescription, EmptyTitle } from '@snitt-ui/react/empty';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SidebarContent, SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@snitt-ui/react/sidebar';
import { Tabs, TabsContent, TabsCount, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { emailOf, incoming, products, start, statuses, TODAY, totalOf, type Order, type Status } from './data.ts';
import { Detail, nextStep, StatusBadge } from './detail.tsx';
import { NewOrder, type Draft } from './new-order.tsx';
import { SaveView } from './save-view.tsx';

const pages = [
  { name: 'Home', href: '#home', icon: HouseIcon },
  { name: 'Orders', href: '#orders', icon: InboxIcon },
  { name: 'Products', href: '#products', icon: ShirtIcon },
  { name: 'Customers', href: '#customers', icon: UsersIcon },
];

type Filters = Pick<DataGridState, 'sorting' | 'columnFilters' | 'globalFilter' | 'rowSelection'>;

const clean: Filters = { sorting: [{ id: 'id', desc: true }], columnFilters: [], globalFilter: '', rowSelection: {} };

interface View {
  id: string;
  name: string;
  /** Only orders with this status, before any search or filter. */
  status?: Status;
  search: string;
  filters: DataGridState['columnFilters'];
}

const builtIn: View[] = [
  { id: 'all', name: 'All', search: '', filters: [] },
  { id: 'new', name: 'To pack', status: 'new', search: '', filters: [] },
  { id: 'unpaid', name: 'Unpaid', status: 'unpaid', search: '', filters: [] },
  { id: 'packed', name: 'Packed', status: 'packed', search: '', filters: [] },
];

const inView = (view: View) => (order: Order): boolean => !view.status || order.status === view.status;

const column = dataGridColumns<Order>();

export default function Orders() {
  const [orders, setOrders] = useState(start);
  const [views, setViews] = useState(builtIn);
  const [viewId, setViewId] = useState('all');
  const [grid, setGrid] = useState<Filters>(clean);
  const [openId, setOpenId] = useState<string | null>(null);
  // What the panel shows while it folds away.
  const [lastId, setLastId] = useState('');
  const [reminded, setReminded] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const wide = useMediaQuery('(min-width: 1024px)');
  const heading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const wantsFocus = useRef(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const view = views.find((item) => item.id === viewId) ?? views[0]!;
  const rows = useMemo(() => orders.filter(inView(view)), [orders, view]);
  const shown = orders.find((order) => order.id === (openId ?? lastId));

  const open = (id: string): void => {
    wantsFocus.current = true;
    setOpenId(id);
    setLastId(id);
  };

  const close = (): void => {
    setOpenId(null);
    root.current?.querySelector<HTMLElement>(`[data-open-order="${openId}"]`)?.focus();
  };

  useEffect(() => {
    if (wantsFocus.current) heading.current?.focus({ preventScroll: true });
    wantsFocus.current = false;
  }, [openId]);

  // On a phone what matters most comes first: which order, and where it stands.
  const phone = useMediaQuery('(max-width: 639px)');
  const columns = useMemo(() => {
    const all = [
      column('id', {
        header: 'Order',
        width: phone ? 92 : 112,
        rowHeader: true,
        hideable: false,
        cell: (id) => (
          <Button
            variant="ghost"
            size="xs"
            data-open-order={id}
            aria-expanded={openId === id}
            className={openId === id ? '-ms-2 bg-foreground text-background not-aria-disabled:hover:bg-foreground not-aria-disabled:hover:text-background forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]! forced-colors:forced-color-adjust-none' : '-ms-2 underline underline-offset-4'}
            onClick={() => open(id)}
          >
            {id}
          </Button>
        ),
      }),
      column('customer', { header: 'Customer', width: 156 }),
      column('status', {
        header: 'Status',
        type: 'select',
        width: phone ? 116 : 124,
        options: statuses.map(({ value, label }) => ({ value, label })),
        cell: (status) => <StatusBadge status={status} />,
      }),
      column('total', { header: 'Total', type: 'number', width: 112, format: { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } }),
      column('placed', { header: 'Placed', type: 'date', width: 108, format: { day: 'numeric', month: 'short' } }),
    ];
    const [id, customer, status, ...rest] = all;
    return phone ? [id!, status!, customer!, ...rest] : all;
  }, [openId, phone]);

  const setStatus = (ids: string[], to: Status, said: string): void => {
    const before = orders;
    setOrders((now) => now.map((order) => (ids.includes(order.id) ? { ...order, status: to } : order)));
    toast.success(said, {
      duration: 8000,
      action: {
        label: 'Undo',
        onClick: () => setOrders((now) => now.map((order) => (ids.includes(order.id) ? before.find((old) => old.id === order.id)! : order))),
      },
    });
  };

  const advance = (order: Order): void => {
    const next = nextStep[order.status];
    if (next?.to) return setStatus([order.id], next.to, `Order ${order.id} is ${next.to}`);
    setReminded((now) => [...now, order.id]);
    toast.success('Reminder sent', { description: `To ${order.email}.` });
  };

  const moveMany = (selected: Order[], from: Status, to: Status, clear: () => void): void => {
    const ids = selected.filter((order) => order.status === from).map((order) => order.id);
    if (!ids.length) {
      toast.info(from === 'new' ? 'None of these are waiting to be packed' : 'None of these are packed yet');
      return;
    }
    clear();
    setStatus(ids, to, `${ids.length === 1 ? '1 order' : `${ids.length} orders`} marked as ${to}`);
  };

  const choose = (id: string): void => {
    const next = views.find((item) => item.id === id)!;
    setViewId(id);
    setGrid({ ...clean, globalFilter: next.search, columnFilters: next.filters });
  };

  const changed = grid.globalFilter !== view.search || JSON.stringify(grid.columnFilters) !== JSON.stringify(view.filters);

  const save = (name: string): void => {
    const id = `saved-${views.length}`;
    setViews((now) => [...now, { id, name, status: view.status, search: grid.globalFilter, filters: grid.columnFilters }]);
    setViewId(id);
    toast.success(`View “${name}” saved`);
  };

  const refresh = (): void => {
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      if (orders.some((order) => order.id === incoming.id)) return void toast('No new orders');
      setOrders((now) => [incoming, ...now]);
      toast.success('1 new order', { description: `${incoming.id} from ${incoming.customer}.` });
    }, 900);
  };

  const create = (draft: Draft): void => {
    const product = products.find((item) => item.value === draft.product)!;
    const lines = [{ product: product.label, quantity: draft.quantity, price: product.price }];
    const id = `NL-${Math.max(...orders.map((order) => Number(order.id.slice(3))), 1043) + 1}`;
    const order: Order = {
      id,
      customer: draft.customer,
      email: draft.email || emailOf(draft.customer),
      address: 'Picks up in the shop',
      status: 'unpaid',
      placed: TODAY,
      lines,
      total: totalOf(lines),
    };
    setOrders((now) => [order, ...now]);
    setAdding(false);
    setViewId('all');
    setGrid(clean);
    toast.success(`Order ${id} created`, { description: `Payment link sent to ${order.email}.` });
    // After the dialog has handed the focus back.
    timer.current = window.setTimeout(() => open(id), 250);
  };

  const panel = shown ? (
    <Detail
      order={shown}
      headingRef={heading}
      reminded={reminded.includes(shown.id)}
      onAdvance={advance}
      onClose={wide ? close : undefined}
    />
  ) : null;

  return (
    <AppShell
      ref={root}
      asideOpen={wide && openId !== null}
      asideDrawerQuery="(max-width: 1023px)"
      className="[--app-shell-aside-width:20rem]"
      onKeyDown={(event) => {
        // Escape in the grid, a menu or a field belongs to them first.
        if (event.key === 'Escape' && !event.defaultPrevented && openId && wide && (event.target as Element).closest('[data-slot="app-shell-aside"]')) close();
      }}
    >
      <AppShellHeader>
        <AppShellTrigger />
        <MountainIcon aria-hidden="true" className="size-5 shrink-0" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">Nordlund &amp; Co</p>
        <Button variant="ghost" size="icon-sm" aria-label="Check for new orders" loading={loading} onClick={refresh}>
          <RefreshCwIcon aria-hidden="true" />
        </Button>
        <Dialog open={adding} onOpenChange={setAdding}>
          <DialogTrigger render={<Button size="sm" variant={openId ? 'secondary' : 'default'} />}>
            <ButtonIcon>
              <PlusIcon aria-hidden="true" />
            </ButtonIcon>
            New order
          </DialogTrigger>
          <DialogContent>
            <NewOrder onCreate={create} />
          </DialogContent>
        </Dialog>
      </AppShellHeader>
      <AppShellSidebar>
        <SidebarContent>
          <SidebarGroup className="pt-2">
            <SidebarMenu>
              {pages.map(({ name, href, icon: Icon }) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton isActive={name === 'Orders'} render={<a href={href} />}>
                    <Icon aria-hidden="true" /> {name}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </AppShellSidebar>
      <AppShellMain>
        <div className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
          <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
          <Tabs value={view.id} onValueChange={(id) => choose(String(id))}>
            <TabsList aria-label="Saved views" variant="line">
              {views.map((item) => (
                <TabsTrigger key={item.id} value={item.id}>
                  {item.name}
                  <TabsCount>
                    <NumberTicker value={orders.filter(inView(item)).length} />
                  </TabsCount>
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={view.id}>
              <DataGrid
                aria-label={`Orders, ${view.name}`}
                data={rows}
                columns={columns}
                getRowId={(order) => order.id}
                selectable
                toolbar
                exportName="orders"
                loading={loading}
                scrollClassName="max-h-none"
                state={grid}
                onStateChange={({ sorting, columnFilters, globalFilter, rowSelection }) =>
                  setGrid({ sorting, columnFilters, globalFilter, rowSelection })
                }
                toolbarActions={changed ? <SaveView taken={views.map((item) => item.name)} onSave={save} /> : null}
                selectionActions={(selected, clear) => (
                  <>
                    {/* A phone has no room for the words beside the count. */}
                    <ActionBarButton aria-label={phone ? 'Mark as packed' : undefined} onClick={() => moveMany(selected, 'new', 'packed', clear)}>
                      {phone ? <PackageCheckIcon aria-hidden="true" /> : 'Mark as packed'}
                    </ActionBarButton>
                    <ActionBarButton aria-label={phone ? 'Mark as sent' : undefined} onClick={() => moveMany(selected, 'packed', 'sent', clear)}>
                      {phone ? <TruckIcon aria-hidden="true" /> : 'Mark as sent'}
                    </ActionBarButton>
                  </>
                )}
                empty={
                  <Empty>
                    <EmptyArt name="start" />
                    <EmptyTitle>Nothing in {view.name}</EmptyTitle>
                    <EmptyDescription>Orders show up here when they reach this step.</EmptyDescription>
                  </Empty>
                }
              />
            </TabsContent>
          </Tabs>
        </div>
      </AppShellMain>
      {wide ? (
        <AppShellAside>{panel}</AppShellAside>
      ) : (
        <Drawer side="inline-end" open={openId !== null} onOpenChange={(next) => (next ? null : close())}>
          <DrawerContent className="w-full max-w-full overflow-y-auto sm:w-96" initialFocus={heading}>
            <DrawerTitle className="sr-only">Order details</DrawerTitle>
            {panel}
          </DrawerContent>
        </Drawer>
      )}
      {/* Out of the way of the panel's button, which is pressed again and again. */}
      <Toaster position={wide ? 'bottom-center' : 'top-center'} />
    </AppShell>
  );
}
