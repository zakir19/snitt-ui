import { ArchiveIcon, BellIcon, MoreHorizontalIcon, PackageCheckIcon, TruckIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Avatar, AvatarBadge } from '@snitt-ui/react/avatar';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@snitt-ui/react/dropdown-menu';
import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { cn } from '@snitt-ui/react/lib/utils';
import { Meter, MeterLabel, MeterValue } from '@snitt-ui/react/meter';
import { NumberField } from '@snitt-ui/react/number-field';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { Switch } from '@snitt-ui/react/switch';
import { toast } from '@snitt-ui/react/toast';

/** What is inside a piece. The frame around it is up to the page. */
function Content({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('@container grid h-full min-w-0 content-start gap-5 p-6', className)}>{children}</div>;
}

const SALES = {
  day: { total: 18_400, change: 0.12, bars: [4, 7, 5, 9, 14, 11, 8] },
  week: { total: 126_900, change: 0.08, bars: [12, 9, 14, 11, 17, 22, 15] },
  month: { total: 542_300, change: -0.03, bars: [18, 21, 16, 24, 19, 14, 20] },
} as const;
type Period = keyof typeof SALES;

export function Sales() {
  const [period, setPeriod] = useState<Period>('week');
  const { total, change, bars } = SALES[period];
  const top = Math.max(...bars);
  return (
    <Content className="content-between gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <p className="text-sm text-muted-foreground">Sales</p>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <NumberTicker
              value={total}
              format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
              className="text-3xl font-semibold tracking-tight"
            />
            <Badge tone={change > 0 ? 'success' : 'destructive'} variant="soft">
              {new Intl.NumberFormat('en', { style: 'percent', signDisplay: 'always' }).format(change)}
            </Badge>
          </p>
        </div>
        <SegmentedControl aria-label="Period" value={period} onValueChange={(value) => setPeriod(value as Period)}>
          <SegmentedControlItem value="day">Day</SegmentedControlItem>
          <SegmentedControlItem value="week">Week</SegmentedControlItem>
          <SegmentedControlItem value="month">Month</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div role="img" aria-label={`Sales went ${change > 0 ? 'up' : 'down'} this ${period}`} className="flex h-32 items-end gap-0.5">
        {bars.map((bar, index) => (
          <span
            key={index}
            style={{ scale: `1 ${bar / top}` }}
            className={cn(
              'h-full flex-1 origin-bottom rounded-t-sm [transition:scale_var(--spring-move),background-color_150ms] motion-reduce:transition-none',
              bar === top ? 'bg-primary' : 'bg-chart-1/30',
            )}
          />
        ))}
      </div>
    </Content>
  );
}

const CARRIERS = [
  { value: 'postnord', label: 'PostNord' },
  { value: 'bring', label: 'Bring' },
  { value: 'pickup', label: 'Pick up in the shop' },
];

export function NewOrder() {
  return (
    <Content>
      <h3 className="font-semibold">Shell jacket, black</h3>
      <FieldGroup>
        <Field>
          <FieldLabel>Quantity</FieldLabel>
          <NumberField defaultValue={2} min={1} max={20} />
        </Field>
        <Field>
          <FieldLabel nativeLabel={false}>
            Carrier
          </FieldLabel>
          <Select items={CARRIERS} defaultValue="postnord">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARRIERS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field orientation="inline">
          <Checkbox defaultChecked />
          <FieldLabel>Wrap it as a gift</FieldLabel>
        </Field>
        <Button onClick={() => toast.success('Order placed', { description: 'Two shell jackets are on their way.' })}>Place order</Button>
      </FieldGroup>
    </Content>
  );
}

const ORDERS = [
  { id: 'NL-1042', name: 'Maja Lindqvist', status: 'online' as const },
  { id: 'NL-1041', name: 'Aksel Berg', status: 'away' as const },
  { id: 'NL-1040', name: 'Noor Haddad', status: 'online' as const },
];

export function Orders() {
  return (
    <Content>
      <h3 className="font-semibold">Ready to pack</h3>
      <ul className="grid gap-4">
        {ORDERS.map(({ id, name, status }) => (
          <li key={id} className="flex items-center gap-3">
            <Avatar name={name}>
              <AvatarBadge status={status} />
            </Avatar>
            <span className="grid min-w-0 flex-1 text-sm">
              <span className="truncate font-medium">{name}</span>
              <span className="text-muted-foreground">{id}</span>
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${id}`} />}>
                <MoreHorizontalIcon aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => toast.success(`${id} is packed`)}>
                  <PackageCheckIcon aria-hidden="true" />
                  Mark as packed
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast(`Pickup booked for ${id}`)}>
                  <TruckIcon aria-hidden="true" />
                  Book a pickup
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => toast(`${id} archived`)}>
                  <ArchiveIcon aria-hidden="true" />
                  Archive
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>
    </Content>
  );
}

export function Stock() {
  return (
    <Content>
      <h3 className="font-semibold">Stock</h3>
      <Meter
        segments={[
          { id: 'jackets', label: 'Jackets', value: 38 },
          { id: 'boots', label: 'Boots', value: 22 },
          { id: 'packs', label: 'Backpacks', value: 14 },
        ]}
      >
        <MeterLabel>Shelves in use</MeterLabel>
        <MeterValue />
      </Meter>
    </Content>
  );
}

export function Alerts() {
  return (
    <Content>
      <h3 className="flex items-center gap-2 font-semibold">
        <BellIcon aria-hidden="true" className="size-4" />
        Tell me about
      </h3>
      <FieldGroup className="gap-4">
        {['New orders', 'Low stock', 'Returns'].map((name, index) => (
          <Field key={name} orientation="horizontal">
            <FieldLabel>{name}</FieldLabel>
            <Switch defaultChecked={index < 2} />
          </Field>
        ))}
      </FieldGroup>
    </Content>
  );
}

/** Real parts of a small shop, to judge a theme by. */
export function PreviewBoard({ className }: { className?: string }) {
  return (
    <div className={cn('grid page-cut sm:grid-cols-2 xl:grid-cols-3 xl:grid-rows-[auto_auto_1fr]', className)}>
      <section aria-label="Sales" className="page-piece sm:col-span-2">
        <Sales />
      </section>
      <section aria-label="New order" className="page-piece sm:row-span-2 xl:col-start-3 xl:row-start-1 xl:rounded-se-3xl">
        <NewOrder />
      </section>
      <section aria-label="Orders to pack" className="page-piece">
        <Orders />
      </section>
      <section aria-label="Stock" className="page-piece">
        <Stock />
      </section>
      <section aria-label="Alerts" className="page-piece rounded-b-3xl sm:col-span-2 xl:col-span-3 xl:rounded-es-lg">
        <Alerts />
      </section>
    </div>
  );
}
