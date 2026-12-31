'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BoxesIcon,
  ChartColumnIcon,
  CreditCardIcon,
  HouseIcon,
  InboxIcon,
  MountainIcon,
  PackageCheckIcon,
  SettingsIcon,
  ShirtIcon,
  TruckIcon,
  Undo2Icon,
  UsersIcon,
} from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';
import { AppShell, AppShellHeader, AppShellMain, AppShellSidebar, AppShellTrigger } from '@snitt-ui/react/app-shell';
import { Avatar } from '@snitt-ui/react/avatar';
import { Badge } from '@snitt-ui/react/badge';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { BarGraph } from '@snitt-ui/react/chart';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { Empty, EmptyArt, EmptyDescription, EmptyTitle } from '@snitt-ui/react/empty';
import { Meter, MeterLabel, MeterValue } from '@snitt-ui/react/meter';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import {
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@snitt-ui/react/sidebar';
import { StatDelta, StatValue } from '@snitt-ui/react/stat';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { Timeline, TimelineContent, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from '@snitt-ui/react/timeline';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { dateFormat } from '@snitt-ui/react/lib/intl';
import { changes, low, periods, salesOf, toPack, type Change, type Kind, type Low, type PackOrder, type Period } from './data.ts';

const money: Intl.NumberFormatOptions = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 };

const pages = [
  { name: 'Home', href: '#home', icon: HouseIcon },
  { name: 'Orders', href: '#orders', icon: InboxIcon },
  { name: 'Products', href: '#products', icon: ShirtIcon },
  { name: 'Customers', href: '#customers', icon: UsersIcon },
  { name: 'Reports', href: '#reports', icon: ChartColumnIcon },
];

const marks: Record<Kind, typeof TruckIcon> = {
  sent: TruckIcon,
  paid: CreditCardIcon,
  return: Undo2Icon,
  packed: PackageCheckIcon,
  ordered: BoxesIcon,
};

/** A part of the page: one piece of the block, cut from the others. */
function Panel({ id, title, action, className = '', children }: { id: string; title: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`flex min-w-0 flex-col gap-4 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6 ${className}`}>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Sales() {
  const [period, setPeriod] = useState<Period>('days');
  const shown = periods[period];
  const sales = salesOf(period);
  const locale = useLocale();
  const writeDate = (name: string): string => {
    const date = name.slice(0, 10);
    const options: Intl.DateTimeFormatOptions = period === 'months' ? { month: 'short' } : { day: 'numeric', month: 'short' };
    return dateFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${date}${date.length === 7 ? '-01' : ''}T00:00:00Z`));
  };
  return (
    <section aria-labelledby="sales-title" className="@container grid min-w-0 gap-5 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6">
      <div className="grid items-start gap-4 @lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <h2 id="sales-title" className="text-sm text-muted-foreground">
            Sales, last {shown.name}
          </h2>
          <StatValue value={sales} format={money} className="text-4xl sm:text-5xl" />
          <StatDelta value={sales / shown.before - 1} className="mt-1">
            on {shown.against}
          </StatDelta>
        </div>
        <SegmentedControl aria-label="Period" size="sm" value={period} onValueChange={(next) => setPeriod(next as Period)} className="@max-lg:w-full">
          {(Object.keys(periods) as Period[]).map((key) => (
            <SegmentedControlItem key={key} value={key}>
              {periods[key].name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <BarGraph label={`Sales, last ${shown.name}`} data={shown.rows} index="date" formatIndex={writeDate} series={[{ key: 'sales', label: 'Sales' }]} format={money} height={180} tableToggle={false} />
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        <div>
          <dt className="text-sm text-muted-foreground">Orders</dt>
          <dd className="text-xl font-semibold">
            <NumberTicker value={shown.orders} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Average order</dt>
          <dd className="text-xl font-semibold">
            <NumberTicker value={Math.round(sales / shown.orders)} format={money} />
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** One order to pack: tick what is in the box, then close it. */
function PackList({ order, onPacked }: { order: PackOrder; onPacked: () => void }) {
  const [ticked, setTicked] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const missing = order.lines.filter((line) => !ticked.includes(line.id));

  return (
    <div className="grid gap-3">
      <ul ref={list} aria-label={`In order ${order.id}`} className="grid gap-1">
        {order.lines.map((line) => (
          <li key={line.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <Checkbox
                checked={ticked.includes(line.id)}
                onCheckedChange={(checked) => setTicked((now) => (checked ? [...now, line.id] : now.filter((id) => id !== line.id)))}
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{line.name}</span> <span className="text-muted-foreground">{line.detail}</span>
              </span>
              <span className="tabular-nums">× {line.quantity}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          size="sm"
          onClick={() => {
            if (!missing.length) return onPacked();
            setTried(true);
            list.current?.querySelector<HTMLElement>('[role="checkbox"][aria-checked="false"]')?.focus();
          }}
        >
          Mark as packed
        </Button>
        <p role="status" className="text-destructive-ink">
          {tried && missing.length ? `Tick ${missing.map((line) => line.name).join(' and ')} first.` : ''}
        </p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [orders, setOrders] = useState(toPack);
  const [open, setOpen] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [ordered, setOrdered] = useState<string[]>([]);
  const [log, setLog] = useState(changes);
  const rows = useListMotion<HTMLDivElement>();
  const board = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<{ id: string; on: 'box' | 'row' } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const waiting = orders.filter((order) => !done.includes(order.id));

  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    const row = board.current?.querySelector(`[data-order="${target.id}"]`);
    const element = target.id ? row?.querySelector<HTMLElement>(target.on === 'box' ? '[role="checkbox"]' : 'button') : board.current;
    if (!element) return;
    focusAfter.current = null;
    element.focus();
  });

  const note = (change: Omit<Change, 'at'>): void => setLog((now) => [{ ...change, at: '2026-06-10T11:20' }, ...now]);

  const pack = (order: PackOrder): void => {
    setDone((now) => [...now, order.id]);
    setOpen([]);
    note({ id: `packed-${order.id}`, kind: 'packed', title: `You packed order ${order.id} for ${order.customer}` });
    // The tick is drawn first, then the row leaves and the others close up.
    timers.current.push(
      window.setTimeout(() => {
        const next = waiting.find((other) => other.id !== order.id);
        focusAfter.current = { id: next?.id ?? '', on: 'row' };
        setOrders((now) => now.filter((other) => other.id !== order.id));
      }, 650),
    );
    toast.success(`Order ${order.id} is packed`, {
      description: `${order.carrier} collects it at ${order.pickup}.`,
      duration: 8000,
      action: {
        label: 'Undo',
        onClick: () => {
          timers.current.forEach(clearTimeout);
          setDone((now) => now.filter((id) => id !== order.id));
          setOrders((now) => toPack.filter((other) => other.id === order.id || now.includes(other)));
          setLog((now) => now.filter((change) => change.id !== `packed-${order.id}`));
          focusAfter.current = { id: order.id, on: 'row' };
        },
      },
    });
  };

  const packNext = (): void => {
    const next = waiting[0];
    if (!next) return;
    focusAfter.current = { id: next.id, on: 'box' };
    setOpen([next.id]);
  };

  const reorder = (item: Low): void => {
    if (ordered.includes(item.id)) return;
    setOrdered((now) => [...now, item.id]);
    note({ id: `ordered-${item.id}`, kind: 'ordered', title: `You ordered ${item.order} more of ${item.name}` });
  };

  return (
    <AppShell>
      <AppShellHeader>
        <AppShellTrigger />
        <MountainIcon aria-hidden="true" className="size-5 shrink-0" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">Nordlund &amp; Co</p>
        <Avatar name="Maja Lindqvist" size="sm" />
      </AppShellHeader>
      <AppShellSidebar>
        <SidebarContent>
          <SidebarGroup className="pt-2">
            <SidebarMenu>
              {pages.map(({ name, href, icon: Icon }) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton isActive={name === 'Home'} render={<a href={href} />}>
                    <Icon aria-hidden="true" /> {name}
                  </SidebarMenuButton>
                  {name === 'Orders' && waiting.length ? (
                    <SidebarMenuBadge>
                      <NumberTicker value={waiting.length} />
                    </SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup className="mt-auto pb-2">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href="#settings" />}>
                  <SettingsIcon aria-hidden="true" /> Settings
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </AppShellSidebar>
      <AppShellMain className="@container bg-background">
        <div className="grid min-h-full content-start gap-(--cut,2px)">
          <div className="rounded-cut border border-transparent bg-card px-4 py-4 sm:px-6">
            <h1 className="text-2xl font-semibold tracking-tight">Wednesday 10 June</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {waiting.length ? `${waiting.length === 1 ? '1 order' : `${waiting.length} orders`} to pack.` : 'Everything is packed.'}
              {waiting.some((order) => order.express) ? ' PostNord express leaves at 14:00.' : null}
            </p>
          </div>
          <div className="grid flex-1 gap-(--cut,2px) @4xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="flex min-w-0 flex-col gap-(--cut,2px)">
              <Sales />
              <Panel
                id="pack-title"
                title="Orders to pack"
                className="flex-1"
                action={
                  waiting.length ? (
                    <Button variant={open.length ? 'secondary' : 'default'} onClick={packNext}>
                      <ButtonIcon>
                        <PackageCheckIcon aria-hidden="true" />
                      </ButtonIcon>
                      Pack next order
                    </Button>
                  ) : null
                }
              >
                <div ref={board} tabIndex={-1} className="sn-focus rounded-lg">
                  {orders.length ? (
                    <Accordion ref={rows} value={open} onValueChange={(next) => setOpen(next as string[])} className="relative">
                      {orders.map((order) => (
                        <AccordionItem key={order.id} value={order.id} data-order={order.id}>
                          <AccordionTrigger className="min-h-14">
                            {done.includes(order.id) ? <StatusIcon status="success" label="Packed" className="size-5" /> : null}
                            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
                              <span className="tabular-nums">{order.id}</span>
                              <span>{order.customer}</span>
                              {order.express ? <Badge tone="warning">By 14:00</Badge> : null}
                              <span className="ms-auto font-normal text-muted-foreground @max-2xl:hidden">{order.carrier}</span>
                            </span>
                          </AccordionTrigger>
                          <AccordionContent>
                            <p className="mb-2 text-muted-foreground">
                              Collected at {order.pickup} by {order.carrier}
                            </p>
                            <PackList order={order} onPacked={() => pack(order)} />
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  ) : (
                    <Empty>
                      <EmptyArt name="start" />
                      <EmptyTitle render={<h3 />}>All orders are packed</EmptyTitle>
                      <EmptyDescription>New orders show up here as they are paid.</EmptyDescription>
                    </Empty>
                  )}
                </div>
              </Panel>
            </div>
            <div className="flex min-w-0 flex-col gap-(--cut,2px)">
              <Panel id="low-title" title="Running low">
                <ul className="grid gap-5">
                  {low.map((item) => {
                    const sent = ordered.includes(item.id);
                    return (
                      <li key={item.id} className="grid gap-2">
                        <Meter
                          value={item.left}
                          max={24}
                          blocks={24}
                          thresholds={[
                            sent
                              ? { from: 0, tone: 'success', text: `${item.order} more arrive on 17 June` }
                              : { from: 0, tone: item.left < 5 ? 'destructive' : 'warning', text: item.note },
                          ]}
                          getAriaValueText={() => `${item.left} left`}
                        >
                          <MeterLabel>{item.name}</MeterLabel>
                          <MeterValue>{() => `${item.left} left`}</MeterValue>
                        </Meter>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="justify-self-start"
                          disabled={sent}
                          focusableWhenDisabled
                          aria-label={sent ? `Ordered ${item.name}` : `Order ${item.order} more of ${item.name}`}
                          onClick={() => reorder(item)}
                        >
                          <TextMorph>{sent ? 'Ordered' : `Order ${item.order} more`}</TextMorph>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
              <Panel id="today-title" title="Today" className="flex-1">
                <Timeline aria-labelledby="today-title">
                  {log.map((change) => {
                    const Mark = marks[change.kind];
                    return (
                      <TimelineItem key={change.id}>
                        <TimelineMarker tone={change.kind === 'packed' || change.kind === 'ordered' ? 'success' : 'default'}>
                          <Mark />
                        </TimelineMarker>
                        <TimelineTitle>{change.title}</TimelineTitle>
                        <TimelineContent>
                          <TimelineTime dateTime={change.at} format={{ timeStyle: 'short' }} />
                        </TimelineContent>
                      </TimelineItem>
                    );
                  })}
                </Timeline>
              </Panel>
            </div>
          </div>
        </div>
      </AppShellMain>
      <Toaster />
    </AppShell>
  );
}
