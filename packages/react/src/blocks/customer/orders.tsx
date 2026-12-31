'use client';

import { useState } from 'react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { Empty, EmptyArt, EmptyDescription, EmptyTitle } from '@snitt-ui/react/empty';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { dateFormat, numberFormat } from '@snitt-ui/react/lib/intl';
import { totalOf, type Order, type Status } from './data.ts';

export const money: Intl.NumberFormatOptions = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 };

const statuses: Record<Status, { label: string; tone: 'info' | 'success' | 'neutral' }> = {
  open: { label: 'Being packed', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  returned: { label: 'Returned', tone: 'neutral' },
};

const filters = { all: 'All', open: 'Open', returned: 'Returned' } as const;

function OrderDialog({ order }: { order: Order }) {
  const locale = useLocale();
  const write = (value: number): string => numberFormat(locale, money).format(value);
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="link" className="h-auto px-0 tabular-nums" aria-label={`Order ${order.id}`}>
            {order.id}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Order {order.id}</DialogTitle>
          <DialogDescription>
            {statuses[order.status].label}. Sent with {order.carrier}.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <DescriptionList layout="side">
            {order.lines.map((line) => [
              <DescriptionTerm key={`${line.name}-term`}>
                <span className="block font-medium text-foreground">{line.name}</span>
                {line.detail}
              </DescriptionTerm>,
              <DescriptionDetails key={line.name} className="text-end tabular-nums">
                {line.quantity} × {write(line.price)}
              </DescriptionDetails>,
            ])}
            <DescriptionTerm className="font-medium">Total</DescriptionTerm>
            <DescriptionDetails className="text-end font-semibold tabular-nums">{write(totalOf(order))}</DescriptionDetails>
          </DescriptionList>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary">Close</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Orders({ orders }: { orders: Order[] }) {
  const [filter, setFilter] = useState<keyof typeof filters>('all');
  const locale = useLocale();
  // Rows fade in after a filter is chosen, not when the page first shows.
  const [filtered, setFiltered] = useState(false);
  const shown = orders.filter((order) => filter === 'all' || order.status === filter);

  return (
    <section aria-labelledby="orders-title" className="grid min-w-0 gap-3 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="orders-title" className="text-base font-semibold">
          Orders
        </h2>
        <SegmentedControl aria-label="Show orders" size="sm" value={filter} onValueChange={(next) => {
          setFilter(next as keyof typeof filters);
          setFiltered(true);
        }}>
          {Object.entries(filters).map(([key, label]) => (
            <SegmentedControlItem key={key} value={key}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <p role="status" className="sr-only">
        {shown.length === 1 ? '1 order shown' : `${shown.length} orders shown`}
      </p>
      <AutoHeight>
        {shown.length ? (
          <Table aria-label="Orders" stack>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Placed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead numeric>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((order) => (
                <TableRow key={order.id} className={filtered ? 'transition-opacity duration-200 starting:opacity-0' : undefined}>
                  <TableCell>
                    <OrderDialog order={order} />
                  </TableCell>
                  <TableCell label="Placed" className="whitespace-nowrap">
                    {dateFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${order.placed}T00:00:00Z`))}
                  </TableCell>
                  <TableCell label="Status">
                    <span>
                      <Badge tone={statuses[order.status].tone}>{statuses[order.status].label}</Badge>
                    </span>
                  </TableCell>
                  <TableCell label="Total" numeric>
                    {numberFormat(locale, money).format(totalOf(order))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Empty>
            <EmptyArt name="search" />
            <EmptyTitle render={<h3 />}>{filter === 'open' ? 'No open orders' : 'No returns'}</EmptyTitle>
            <EmptyDescription>Choose All to see every order.</EmptyDescription>
          </Empty>
        )}
      </AutoHeight>
    </section>
  );
}
