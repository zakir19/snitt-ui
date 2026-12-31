'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { DownloadIcon } from 'lucide-react';
import { BarList } from '@snitt-ui/react/bar-list';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { BarGraph, LineGraph } from '@snitt-ui/react/chart';
import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';
import { DateRangePickerButton, type DateRangePickerButtonProps } from '@snitt-ui/react/date-picker';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { StatDelta } from '@snitt-ui/react/stat';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { addDays, formatDayRange, type DateRange } from '@snitt-ui/react/lib/dates';
import { dateFormat, numberFormat } from '@snitt-ui/react/lib/intl';
import { FIRST_DAY, LAST_DAY, reportFor, type Comparison, type ProductRow, type Report, type Totals } from './data.ts';

const money: Intl.NumberFormatOptions = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 };
const share: Intl.NumberFormatOptions = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 };
const short: Intl.NumberFormatOptions = { ...money, notation: 'compact', maximumFractionDigits: 2 };

const presets: NonNullable<DateRangePickerButtonProps['presets']> = [
  { label: 'Last 7 days', value: { start: addDays(LAST_DAY, -6), end: LAST_DAY } },
  { label: 'Last 28 days', value: { start: addDays(LAST_DAY, -27), end: LAST_DAY } },
  { label: 'Last 12 weeks', value: { start: addDays(LAST_DAY, -83), end: LAST_DAY } },
  { label: 'Last 12 months', value: { start: addDays(LAST_DAY, -363), end: LAST_DAY } },
];

const comparisons: Record<Comparison, string> = { previous: 'Previous', year: 'Last year', none: 'Nothing' };

const measures = {
  sales: { name: 'Sales', format: money, tile: short, good: 'up' },
  orders: { name: 'Orders', format: {}, tile: {}, good: 'up' },
  average: { name: 'Average order', format: money, tile: money, good: 'up' },
  returnRate: { name: 'Return rate', format: share, tile: share, good: 'down' },
} as const satisfies Record<keyof Totals, { name: string; format: Intl.NumberFormatOptions; tile: Intl.NumberFormatOptions; good: 'up' | 'down' }>;

const column = dataGridColumns<ProductRow>();
const plain = { filterable: false, hideable: false, resizable: false } as const;
const columns = [
  column('name', { ...plain, header: 'Product', rowHeader: true, width: 164, minWidth: 140 }),
  column('sales', { ...plain, header: 'Sales', type: 'number', format: money, width: 136 }),
  column('sold', { ...plain, header: 'Sold', type: 'number', width: 100 }),
  column('change', { ...plain, header: 'Change', type: 'number', format: { ...share, signDisplay: 'exceptZero' }, width: 112 }),
  column('returned', { ...plain, header: 'Returned', type: 'number', format: share, width: 124 }),
];

/** A part of the report: a question, the answer in words, then the picture. */
function Panel({ id, title, answer, className = '', children }: { id: string; title: string; answer: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`flex min-w-0 flex-col gap-4 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6 ${className}`}>
      <div className="grid gap-1">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{answer}</p>
      </div>
      {children}
    </section>
  );
}

function Products({ rows }: { rows: ProductRow[] }) {
  const locale = useLocale();
  const write = (value: number, format?: Intl.NumberFormatOptions): string => numberFormat(locale, format).format(value);
  return (
    <Table aria-label="Products" stack>
      <TableHeader>
        <TableRow>
          {['Product', 'Sales', 'Sold', 'Change', 'Returned'].map((name) => (
            <TableHead key={name}>{name}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...rows]
          .sort((a, b) => b.sales - a.sales)
          .map((row) => (
            <TableRow key={row.name}>
              <TableCell className="font-medium">{row.name}</TableCell>
              <TableCell label="Sales">{write(row.sales, money)}</TableCell>
              <TableCell label="Sold">{write(row.sold)}</TableCell>
              <TableCell label="Change">{row.change === null ? 'Not compared' : write(row.change, { ...share, signDisplay: 'exceptZero' })}</TableCell>
              <TableCell label="Returned">{write(row.returned, share)}</TableCell>
            </TableRow>
          ))}
      </TableBody>
    </Table>
  );
}

function toCsv(report: Report): string {
  const lines = [
    ['Product', 'Sold', 'Sales (SEK)', 'Change', 'Returned'],
    ...report.products.map((row) => [row.name, row.sold, row.sales, row.change?.toFixed(3) ?? '', row.returned.toFixed(3)]),
    [],
    ['From', 'Sales (SEK)', 'Orders'],
    ...report.buckets.map((bucket) => [bucket.date, bucket.now.sales, bucket.now.orders]),
  ];
  return lines.map((line) => line.join(',')).join('\r\n');
}

export default function Analytics() {
  const locale = useLocale();
  const [range, setRange] = useState<DateRange>(presets[1]!.value);
  const [comparison, setComparison] = useState<Comparison>('previous');
  const [measure, setMeasure] = useState<keyof Totals>('sales');
  const [exporting, setExporting] = useState(false);
  const report = useMemo(() => reportFor(range, comparison), [range, comparison]);

  const shown = measures[measure];
  const period = formatDayRange(range, locale);
  const earlier = comparison === 'year' ? 'the year before' : 'the period before';
  const percent = (value: number): string => numberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(Math.abs(value));

  const answer = (): string => {
    const { now, then } = report;
    const word = shown.name.toLowerCase();
    if (!then) return report.byWeek ? 'Drawn by week, whole weeks only.' : 'Drawn by day.';
    const change = now[measure] / then[measure] - 1;
    const verdict = Math.abs(change) < 0.005 ? `About the same ${word} as ${earlier}.` : `${percent(change)} ${change > 0 ? 'more' : 'less'} than ${earlier}.`;
    const rate = Math.abs(change) < 0.005 ? verdict : `${change > 0 ? 'Up' : 'Down'} ${percent(change)} on ${earlier}.`;
    const text = measure === 'returnRate' || measure === 'average' ? rate : verdict;
    return report.byWeek ? `${text} Drawn by week.` : text;
  };

  const top = report.channels.reduce((best, channel) => (channel.now > best.now ? channel : best));
  const why = report.reasons.reduce((best, reason) => (reason.value > best.value ? reason : best));
  const returned = report.reasons.reduce((all, reason) => all + reason.value, 0);

  const then = comparison === 'year' ? 'Year before' : 'Period before';
  const series = [
    { key: 'now', label: 'This period' },
    ...(comparison === 'none' ? [] : [{ key: 'then', label: then, color: 'var(--muted-foreground)' }]),
  ];
  // Keyed by place in line, so that a new period moves the points instead of replacing them.
  // A week is named by its first and last day, so the chart never takes it for the day it starts on.
  const trend = report.buckets.map((bucket) => ({
    date: report.byWeek ? `${bucket.date}/${addDays(bucket.date, 6)}` : bucket.date,
    now: bucket.now[measure],
    then: bucket.then?.[measure] ?? null,
  }));

  const exportReport = async (): Promise<void> => {
    setExporting(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(report)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-${range.start}-to-${range.end}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExporting(false);
    toast.success('Report downloaded', { description: link.download });
  };

  return (
    <main className="@container min-h-dvh bg-background p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Sales report</h1>
            <p className="mt-1 text-sm text-muted-foreground">Nordlund & Co, all shops. Figures up to yesterday.</p>
          </div>
          <Button loading={exporting} onClick={() => void exportReport()}>
            <ButtonIcon>
              <DownloadIcon aria-hidden="true" />
            </ButtonIcon>
            Export report
          </Button>
        </header>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="w-full sm:w-64">
            <DateRangePickerButton
              aria-label="Period"
              className="w-full"
              min={FIRST_DAY}
              max={LAST_DAY}
              clearable={false}
              presets={presets}
              value={range}
              onValueChange={(next) => next && setRange(next)}
            />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <span id="compare-label" className="text-sm text-muted-foreground">
              Compare with
            </span>
            <SegmentedControl aria-labelledby="compare-label" size="sm" value={comparison} onValueChange={(next) => setComparison(next as Comparison)}>
              {Object.entries(comparisons).map(([key, label]) => (
                <SegmentedControlItem key={key} value={key}>
                  {label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
        </div>
        <p role="status" className="sr-only">
          Showing {period}
        </p>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-(--cut,2px) overflow-clip rounded-xl">
          {/* The figures are the tabs of the chart under them: press one to draw it. */}
          <section aria-labelledby="trend-title" className="min-w-0 rounded-cut border border-transparent bg-card text-card-foreground">
            <Tabs value={measure} onValueChange={(next) => setMeasure(next as keyof Totals)}>
              <TabsList variant="line" aria-label="Figure to draw" className="grid w-full grid-cols-2 gap-1 p-2 @3xl:grid-cols-4">
                {(Object.keys(measures) as (keyof Totals)[]).map((key) => {
                  const { name, tile, good } = measures[key];
                  return (
                    <TabsTrigger key={key} value={key} className="h-auto min-w-0 flex-col items-start justify-start gap-1 px-2 py-3 text-start whitespace-normal sm:px-4">
                      <span className="font-normal">{name}</span>
                      <NumberTicker value={report.now[key]} format={tile} className="text-2xl font-semibold tracking-tight text-foreground proportional-nums sm:text-3xl" />
                      {report.then ? (
                        <StatDelta value={report.now[key] / report.then[key] - 1} good={good} className="font-normal" />
                      ) : (
                        // The room stays, so that nothing below jumps when the comparison goes.
                        <span className="h-5" />
                      )}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
              <TabsContent value={measure} className="grid gap-4 p-4 sm:px-6 sm:pb-6">
                <div className="grid gap-1">
                  <h2 id="trend-title" className="text-base font-semibold">
                    {shown.name} over time
                  </h2>
                  <p className="text-sm text-muted-foreground">{answer()}</p>
                </div>
                <LineGraph
                  label={`${shown.name}, ${period}`}
                  data={trend}
                  index="date"
                  formatIndex={(name) => dateFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${name.slice(0, 10)}T00:00:00Z`))}
                  series={series}
                  format={shown.format}
                  height={260}
                />
              </TabsContent>
            </Tabs>
          </section>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-(--cut,2px) @4xl:grid-cols-2">
            <Panel id="channels-title" title="Where sales come from" answer={`${top.name} brought the most, ${percent(top.now / report.now.sales)} of sales.`}>
              <BarGraph horizontal label={`Sales by shop, ${period}`} data={report.channels} index="name" series={series} format={money} height={220} />
            </Panel>
            <Panel
              id="returns-title"
              title="Why things came back"
              answer={returned ? `“${why.name}” leads, with ${why.value} of ${returned} returns.` : 'Nothing came back in this period.'}
            >
              <BarList data={returned ? report.reasons : []} />
            </Panel>
          </div>

          <Panel id="products-title" title="Products" answer={comparison === 'none' ? period : `${period}. Change is against ${earlier}.`}>
            {/* A grid to sort where there is room, one product after the other on a phone. */}
            <div className="hidden @2xl:block">
              <DataGrid
                aria-labelledby="products-title"
                data={report.products}
                columns={columns}
                getRowId={(row) => row.name}
                initialState={{ sorting: [{ id: 'sales', desc: true }] }}
                toolbar={false}
              />
            </div>
            <div className="@2xl:hidden">
              <Products rows={report.products} />
            </div>
          </Panel>
        </div>
      </div>
      <Toaster />
    </main>
  );
}
