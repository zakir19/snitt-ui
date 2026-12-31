'use client';

import { ChartColumnIcon, TableIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import * as Recharts from 'recharts';
import { useElementSize } from '../../hooks/use-element-size.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { dateFormat, listFormat, numberFormat } from '../../lib/intl.ts';
import { prefersReducedMotion, restTime, springAt, SPRINGS } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useDirection, useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = {
  showTable: 'Show table',
  showChart: 'Show chart',
  empty: 'No data for this period',
  loading: 'Loading chart',
  total: 'Total',
  other: 'Other',
  series: 'Series',
  name: 'Name',
  hint: 'Use the arrow keys to move between points.',
};

export type ChartLabels = Partial<typeof defaultLabels>;

/* ---------------------------------------------------------------------------
 * Parts with the names and shape of shadcn/ui, for charts written with Recharts.
 * ------------------------------------------------------------------------- */

const THEMES = { light: '', dark: '.dark' } as const; // lint-ok: dark - the selector of the dark theme, as in shadcn/ui

export type ChartConfig = Record<
  string,
  { label?: ReactNode; icon?: ComponentType } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  )
>;

const ConfigContext = createContext<ChartConfig | null>(null);

function useChartConfig(): ChartConfig {
  const config = use(ConfigContext);
  if (!config) throw new Error('This part has to be inside a ChartContainer.');
  return config;
}

/** Writes `--color-<key>` for every entry of the config, so series can say `fill="var(--color-sales)"`. */
function ChartStyle({ id, config }: { id: string; config: ChartConfig }) {
  const colored = Object.entries(config).filter(([, item]) => item.color || item.theme);
  if (!colored.length) return null;
  const css = Object.entries(THEMES)
    .map(([theme, selector]) => {
      const lines = colored.map(([key, item]) => `--color-${key}: ${item.theme?.[theme as keyof typeof THEMES] ?? item.color};`);
      return `${selector} [data-chart="${id}"] { ${lines.join(' ')} }`;
    })
    .join('\n');
  // Keys and colours come from the app's own code. Closing the tag early is ruled out anyway.
  return <style dangerouslySetInnerHTML={{ __html: css.replaceAll('</', '<\\/') }} />;
}

/** How Recharts' own elements look inside Snitt: quiet grid, muted ticks, no focus box on every shape. */
const rechartsLook = cn(
  // Recharts writes its default tick grey as an inline style, which only an important class can replace. A fill of your own is left alone.
  "[&_.recharts-text[fill='#666']]:fill-muted-foreground!", // lint-ok: raw-color - matches Recharts' default so it can be replaced
  "[&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border", // lint-ok: raw-color - matches Recharts' default so it can be replaced
  "[&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border", // lint-ok: raw-color - matches Recharts' default so it can be replaced
  "[&_.recharts-reference-line_[stroke='#ccc']]:stroke-border", // lint-ok: raw-color - matches Recharts' default so it can be replaced
  '[&_.recharts-curve.recharts-tooltip-cursor]:stroke-input [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-accent',
  "[&_.recharts-dot[stroke='#fff']]:stroke-background [&_.recharts-sector[stroke='#fff']]:stroke-background", // lint-ok: raw-color - matches Recharts' default so it can be replaced
);

export interface ChartContainerProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Names, icons and colours of the series, by data key. */
  config: ChartConfig;
  /** One Recharts chart. */
  children: ComponentProps<typeof Recharts.ResponsiveContainer>['children'];
  /** Size used before the box is measured, for server rendering. */
  initialDimension?: { width: number; height: number };
}

/** A box for one Recharts chart. It follows the width, and gives the series their colours. */
function ChartContainer({ id, config, className, children, initialDimension, ...props }: ChartContainerProps) {
  const own = useId().replaceAll(':', '');
  const chart = `chart-${id ?? own}`;
  return (
    <ConfigContext value={config}>
      <div
        data-slot="chart"
        data-chart={chart}
        className={cn('flex aspect-video w-full justify-center text-xs', rechartsLook, className)}
        {...props}
      >
        <ChartStyle id={chart} config={config} />
        <Recharts.ResponsiveContainer initialDimension={initialDimension ?? { width: 320, height: 180 }}>{children}</Recharts.ResponsiveContainer>
      </div>
    </ConfigContext>
  );
}

/** Recharts' tooltip. Pass `content={<ChartTooltipContent />}`. It glides from point to point. */
function ChartTooltip(props: ComponentProps<typeof Recharts.Tooltip>) {
  return <Recharts.Tooltip animationDuration={150} animationEasing="ease-out" {...props} />;
}

const surface = 'rounded-xl border border-transparent bg-popover text-popover-foreground shadow-lg';

interface TooltipRow {
  key: string;
  name: ReactNode;
  value: ReactNode;
  color?: string;
  icon?: ComponentType;
}

/** The inside of a tooltip: what is pointed at, then one row per series with a short line of its colour. */
function TooltipBody({
  title,
  rows,
  indicator = 'line',
  hideIndicator,
}: {
  title?: ReactNode;
  rows: TooltipRow[];
  indicator?: 'line' | 'dot' | 'dashed';
  hideIndicator?: boolean;
}) {
  return (
    <>
      {title ? <div className="font-medium">{title}</div> : null}
      <div className="grid gap-0.5">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-2">
            {row.icon ? (
              <row.icon />
            ) : hideIndicator || !row.color ? null : (
              <span
                aria-hidden="true"
                className={cn(
                  'shrink-0 rounded-full forced-colors:forced-color-adjust-none',
                  indicator === 'dot' ? 'size-2.5' : indicator === 'dashed' ? 'h-0 w-3 border-t-2 border-dashed bg-transparent!' : 'h-0.5 w-3',
                )}
                style={{ backgroundColor: row.color, borderColor: row.color }}
              />
            )}
            <span className="text-muted-foreground">{row.name}</span>
            <span className="ms-auto ps-4 font-medium tabular-nums">{row.value}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export interface ChartTooltipContentProps
  extends Omit<Partial<Recharts.TooltipContentProps>, 'content' | 'formatter' | 'labelFormatter'> {
  className?: string;
  /** How the colour of a series is shown. @default 'dot' */
  indicator?: 'line' | 'dot' | 'dashed';
  /** Leaves the heading out. */
  hideLabel?: boolean;
  /** Leaves the colour mark out of each row. */
  hideIndicator?: boolean;
  /** Field to read the series name from, instead of the data key. */
  nameKey?: string;
  /** Field to read the heading from. */
  labelKey?: string;
  /** Classes for the heading. */
  labelClassName?: string;
  /** One colour for every indicator. */
  color?: string;
  /** Writes the heading your own way. */
  labelFormatter?: Recharts.TooltipProps['labelFormatter'];
  /** Writes each value your own way. */
  formatter?: Recharts.TooltipProps['formatter'];
}

/** A Snitt tooltip for `ChartTooltip`. */
function ChartTooltipContent({
  active,
  payload,
  label,
  className,
  indicator = 'dot',
  hideLabel = false,
  hideIndicator = false,
  nameKey,
  labelKey,
  labelClassName,
  labelFormatter,
  formatter,
  color,
}: ChartTooltipContentProps) {
  const config = useChartConfig();
  const locale = useLocale();
  if (!active || !payload?.length) return null;

  const find = (item: (typeof payload)[number], key: string | undefined) => {
    const data = item.payload as Record<string, unknown> | undefined;
    const own = key ? ((item as unknown as Record<string, unknown>)[key] ?? data?.[key]) : undefined;
    const name = String(own ?? key ?? item.name ?? item.dataKey ?? 'value');
    return { name, entry: config[name] ?? config[String(item.dataKey)] };
  };

  const first = payload[0]!;
  const heading = labelKey ? find(first, labelKey).entry?.label : ((typeof label === 'string' ? config[label]?.label : undefined) ?? label);
  const title = hideLabel ? null : labelFormatter ? labelFormatter(heading, payload) : heading;

  const rows = payload
    .filter((item) => item.type !== 'none')
    .map((item, index): TooltipRow => {
      const { name, entry } = find(item, nameKey);
      const written = formatter && item.value !== undefined ? formatter(item.value, item.name as never, item, index, payload) : undefined;
      return {
        key: `${name}-${index}`,
        name: entry?.label ?? item.name,
        value: written ?? (typeof item.value === 'number' ? numberFormat(locale).format(item.value) : String(item.value ?? '')),
        color: color ?? (item.payload as { fill?: string } | undefined)?.fill ?? item.color,
        icon: hideIndicator ? undefined : entry?.icon,
      };
    });

  return (
    <div data-slot="chart-tooltip-content" className={cn('grid min-w-32 gap-1.5 px-3 py-2 text-xs', surface, className)}>
      <TooltipBody
        title={title ? <span className={labelClassName}>{title}</span> : null}
        rows={rows}
        indicator={indicator}
        hideIndicator={hideIndicator}
      />
    </div>
  );
}

/** Recharts' legend. Pass `content={<ChartLegendContent />}`. Names keep the order of the series. */
function ChartLegend(props: ComponentProps<typeof Recharts.Legend>) {
  return <Recharts.Legend itemSorter={null} {...props} />;
}

export interface ChartLegendContentProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Handed over by Recharts. */
  payload?: readonly Recharts.LegendPayload[];
  /**
   * Where Recharts put the legend, which decides the side of the spacing.
   * @default 'bottom'
   */
  verticalAlign?: 'top' | 'middle' | 'bottom';
  /** Always show the colour, not the icon from the config. */
  hideIcon?: boolean;
  /** Field to read the series name from. */
  nameKey?: string;
}

/** A Snitt legend for `ChartLegend`. */
function ChartLegendContent({ payload, verticalAlign = 'bottom', hideIcon = false, nameKey, className, ...props }: ChartLegendContentProps) {
  const config = useChartConfig();
  if (!payload?.length) return null;
  // Recharts hands over all its own legend settings too. Only what a div understands goes on.
  const rest = Object.fromEntries(Object.entries(props).filter(([name]) => /^(?:id|style|role|ref|title|data-|aria-)/.test(name)));
  return (
    <div
      data-slot="chart-legend-content"
      className={cn('flex flex-wrap items-center justify-center gap-x-4 gap-y-1', verticalAlign === 'top' ? 'pb-3' : 'pt-3', className)}
      {...rest}
    >
      {payload
        .filter((item) => item.type !== 'none')
        .map((item) => {
          const key = String((nameKey ? (item.payload as unknown as Record<string, unknown> | undefined)?.[nameKey] : undefined) ?? item.dataKey ?? item.value);
          const entry = config[key] ?? config[String(item.value)];
          return (
            <span key={key} className="flex items-center gap-1.5 text-muted-foreground">
              {entry?.icon && !hideIcon ? <entry.icon /> : <Swatch color={item.color} />}
              {entry?.label ?? item.value}
            </span>
          );
        })}
    </div>
  );
}

function Swatch({ color, off }: { color: string | undefined; off?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'size-2.5 shrink-0 rounded-[3px] border-2 transition-[background-color] duration-120 forced-colors:forced-color-adjust-none',
        off && 'bg-transparent!',
      )}
      style={{ borderColor: color, backgroundColor: color }}
    />
  );
}

/* ---------------------------------------------------------------------------
 * Ready-made graphs.
 * ------------------------------------------------------------------------- */

export interface ChartSeries {
  /** Field of the data that holds the numbers. */
  key: string;
  /** Name in the legend, tooltip and table. The key when you leave it out. */
  label?: string;
  /** A colour of your own. Leave it out to get the next chart colour. */
  color?: string;
}

export type ChartDatum = Record<string, string | number | null | undefined>;

interface Series {
  key: string;
  label: string;
  color: string;
}

const palette = (slot: number): string =>
  slot < 5 ? `var(--chart-${slot + 1})` : `var(--chart-${(slot % 8) + 1}, var(--chart-${(slot % 5) + 1}))`;

/**
 * Gives every name a colour the first time it is seen and keeps it, so hiding
 * or filtering one does not repaint the rest.
 */
function useSlots(keys: string[]): (key: string) => string {
  const [known, setKnown] = useState<string[]>(keys);
  const fresh = keys.filter((key) => !known.includes(key));
  if (fresh.length) setKnown([...known, ...new Set(fresh)]);
  return (key) => palette(Math.max(0, known.includes(key) ? known.indexOf(key) : known.length + fresh.indexOf(key)));
}

function useSeries(series: readonly (string | ChartSeries)[]): Series[] {
  const list = series.map((item) => (typeof item === 'string' ? { key: item } : item));
  const color = useSlots(list.map((item) => item.key));
  return list.map((item: ChartSeries) => ({ key: item.key, label: item.label ?? item.key, color: item.color ?? color(item.key) }));
}

/**
 * What is on screen on its way to `target`, on the shared `move` spring. `plan`
 * gives the frames between the two, or nothing when there is nothing to follow.
 * Nothing moves on the first render or with reduced motion. An interrupted
 * movement goes on from what is on screen.
 */
function useSpring<T>(target: T, plan: (from: T, to: T) => ((position: number) => T) | null): T {
  const signature = JSON.stringify(target);
  // What is on screen. It lags behind the target while the marks are on their way.
  const [frame, setFrame] = useState(target);
  const shown = useRef(target);
  const planned = useEffectEvent(plan);

  useLayoutEffect(() => {
    const to = JSON.parse(signature) as T;
    const show = (next: T): void => {
      shown.current = next;
      setFrame(next);
    };
    const between = prefersReducedMotion() ? null : planned(shown.current, to);
    if (!between) {
      if (JSON.stringify(shown.current) !== signature) show(to);
      return;
    }
    const settings = SPRINGS.move;
    const end = restTime(settings);
    const start = performance.now();
    let request = 0;
    const step = (now: number): void => {
      const time = Math.max(0, now - start) / 1000;
      if (time >= end) {
        show(to);
        return;
      }
      show(between(springAt(time, settings).position));
      request = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(request);
  }, [signature]);

  return frame;
}

const blend = (from: number, to: number, way: number): number => from + (to - from) * way;

/** A thousand points moving at once reads as noise and drops frames. */
const MANY = 400;

/** Numbers by name that travel to their new values. New names arrive where they belong. */
function useTween(target: Record<string, number>): Record<string, number> {
  const frame = useSpring(target, (from, to) => {
    const keys = Object.keys(to);
    if (keys.length > MANY || !keys.some((key) => key in from && from[key] !== to[key])) return null;
    return (position) =>
      Object.fromEntries(
        // The ends of an axis do not bounce: past its target, the last tick would blink.
        keys.map((key) => [key, blend(from[key] ?? to[key]!, to[key]!, key.includes('\u0000') ? position : Math.min(1, position))]),
      );
  });
  return Object.fromEntries(Object.entries(target).map(([key, value]) => [key, frame[key] ?? value]));
}

/** One row of a graph, as it stands on the category axis. */
interface Mark {
  id: string;
  /** Where it stands: 0 at the start of the axis, 1 at its end. */
  at: number;
  /** The share of the axis it has to itself, which decides how thick its bars are. */
  size: number;
  values: Record<string, number | null>;
}

interface Scene {
  marks: Mark[];
  min: number;
  max: number;
  /** The share of a row left empty on each side of its bars. */
  gap: number;
  /** Room above the plot, which value labels need. */
  top: number;
}

/** A value of the old line at a place between its points. */
function sample(marks: readonly Mark[], key: string, at: number): number | null {
  const after = marks.findIndex((mark) => mark.at >= at);
  const right = marks[after < 0 ? marks.length - 1 : after]!;
  const left = marks[after < 0 ? marks.length - 1 : Math.max(0, after - 1)]!;
  const from = left.values[key] ?? right.values[key] ?? null;
  const to = right.values[key] ?? from;
  if (from === null || to === null) return null;
  return right.at === left.at ? to : blend(from, to, Math.min(1, Math.max(0, (at - left.at) / (right.at - left.at))));
}

const inView = (at: number): boolean => at > -1e-6 && at < 1 + 1e-6;

/**
 * How one set of rows turns into another. With two names in common the axis
 * zooms: every old place is `a * place + b` of a new one, so rows that are new
 * come from beyond the edge and rows that are gone leave over it. Without them,
 * each place keeps its mark, or with another number of rows the marks rise from
 * the baseline and a line starts on the old line.
 */
function planScene(from: Scene, to: Scene, line: boolean): ((position: number) => Scene) | null {
  const series = Object.keys(to.marks[0]?.values ?? {}).length;
  if (!from.marks.length || !to.marks.length || Math.max(from.marks.length, to.marks.length) * series > MANY) return null;

  const old = new Map(from.marks.map((mark) => [mark.id, mark]));
  const standing = from.marks.filter((mark) => inView(mark.at));
  const shared = to.marks.filter((mark) => old.has(mark.id));
  const zooms = shared.length > 1;
  const first = shared[0]!;
  const last = shared.at(-1)!;
  let a = zooms ? (old.get(last.id)!.at - old.get(first.id)!.at) / (last.at - first.at) : 1;
  let b = zooms ? old.get(first.id)!.at - a * first.at : 0;
  // Sorted the other way round: there is no zoom in that, only rows changing places.
  if (!(a > 0)) [a, b] = [1, 0];

  const risen = (mark: Mark, at: number): Mark['values'] =>
    Object.fromEntries(Object.entries(mark.values).map(([key, value]) => [key, value === null ? null : line ? sample(from.marks, key, at) : 0]));

  const pairs: [Mark, Mark][] = to.marks.map((mark, index) => {
    if (!zooms) {
      const before = standing.length === to.marks.length ? standing[index]! : { ...mark, values: risen(mark, mark.at) };
      return [before, mark];
    }
    const known = old.get(mark.id);
    if (known) return [known, mark];
    const at = a * mark.at + b;
    // Beyond the edge it can be complete already. In view it would pop, so it rises.
    return [{ ...mark, at, size: a * mark.size, values: inView(at) ? risen(mark, at) : mark.values }, mark];
  });
  if (zooms) {
    const names = new Set(to.marks.map((mark) => mark.id));
    for (const mark of from.marks) {
      const at = (mark.at - b) / a;
      if (!names.has(mark.id) && !inView(at)) pairs.push([mark, { ...mark, at, size: mark.size / a }]);
    }
    pairs.sort((one, other) => one[1].at - other[1].at);
  }

  const still =
    from.min === to.min &&
    from.top === to.top &&
    from.max === to.max &&
    pairs.every(([was, is]) => was.at === is.at && Object.entries(is.values).every(([key, value]) => value === null || (was.values[key] ?? value) === value));
  if (still) return null;

  return (position) => {
    // Places and axes do not bounce, or what is at an edge would blink. Values do.
    const way = Math.min(1, position);
    return {
      min: blend(from.min, to.min, way),
      max: blend(from.max, to.max, way),
      gap: blend(from.gap, to.gap, way),
      top: blend(from.top, to.top, way),
      marks: pairs.map(([was, is]) => ({
        id: is.id,
        at: blend(was.at, is.at, way),
        size: blend(was.size, is.size, way),
        values: Object.fromEntries(Object.entries(is.values).map(([key, value]) => [key, value === null ? null : blend(was.values[key] ?? value, value, position)])),
      })),
    };
  };
}

/** Fades in what has just been exchanged, such as the names along an axis. */
function useFadeOnChange(ref: RefObject<HTMLElement | null>, selector: string, signature: string): void {
  const before = useRef(signature);
  useLayoutEffect(() => {
    if (before.current === signature) return;
    before.current = signature;
    for (const node of ref.current?.querySelectorAll(selector) ?? []) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }, [ref, selector, signature]);
}

/** Round numbers that cover the data, at most about five of them. */
function niceScale(min: number, max: number, count = 4): number[] {
  if (min === max) {
    if (max === 0) max = 1;
    else if (max > 0) min = 0;
    else max = 0;
  }
  const rough = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= rough) ?? 10);
  const first = Math.floor(min / step);
  const last = Math.ceil(max / step);
  return Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(12)));
}

const isDay = /^\d{4}-\d{2}(-\d{2})?$/;

/** Writes what stands along the bottom. ISO dates become short dates of the locale. */
function useIndexFormat(custom: ((value: string) => string) | undefined): (value: unknown) => string {
  const locale = useLocale();
  return (value) => {
    const text = String(value ?? '');
    if (custom) return custom(text);
    if (!isDay.test(text)) return text;
    const [year = 0, month = 1, day] = text.split('-').map(Number);
    return dateFormat(locale, {
      timeZone: 'UTC',
      month: 'short',
      ...(day === undefined ? { year: 'numeric' } : { day: 'numeric' }),
    }).format(Date.UTC(year, month - 1, day ?? 1));
  };
}

/** One key per row. Two rows of the same name stay two marks. */
function keysOf(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const before = seen.get(name) ?? 0;
    seen.set(name, before + 1);
    return before ? `${name}\u0001${before}` : name;
  });
}

const textWidth = (text: string): number => Math.ceil(text.length * 6.6);

/** Everything a graph has, whatever its shape. */
export interface GraphProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What the graph shows, for example “Sales per month”. Screen readers and the table use it. */
  label: string;
  /** How to write the values, for example `{ style: 'currency', currency: 'SEK' }`. */
  format?: Intl.NumberFormatOptions;
  /**
   * Height of the plot in pixels.
   * @default 240
   */
  height?: number;
  /**
   * Shows placeholder bars while data is on its way.
   * @default false
   */
  loading?: boolean;
  /**
   * A legend above the plot. Pressing a name hides its series.
   * @default true when there is more than one series
   */
  legend?: boolean;
  /**
   * The button that swaps the graph for a table. Screen readers get the table either way.
   * @default true
   */
  tableToggle?: boolean;
  /** Your translations of the built-in texts. */
  labels?: ChartLabels;
}

interface Frame {
  columns: string[];
  rows: { key: string; head: string; cells: string[] }[];
}

interface LegendItem {
  key: string;
  label: string;
  color: string;
}

interface Point {
  /** Where the tooltip hangs from, inside the plot box. */
  x: number;
  y: number;
  /** Half the width of the marks standing there, which the tooltip stays clear of. */
  clear?: number;
}

/** Which point is looked at, and whether the keyboard put it there. */
interface Pointed {
  index: number;
  keyboard: boolean;
}

/**
 * The part every graph shares: the legend row, the plot with its pointer and
 * keyboard handling, the tooltip, the table, and the empty and loading states.
 */
function GraphFrame({
  label,
  loading = false,
  tableToggle = true,
  labels,
  className,
  height,
  table,
  empty,
  legend,
  off: hidden,
  toggle,
  count,
  pointed,
  setPointed,
  locate,
  anchor,
  heading,
  rows,
  horizontal = false,
  plotRef,
  overlay,
  children,
  ...props
}: Omit<GraphProps, 'format' | 'legend' | 'height'> & {
  height: number;
  table: Frame;
  empty: boolean;
  legend: LegendItem[] | null;
  /** Series the legend has put away. */
  off: ReadonlySet<string>;
  toggle: (key: string) => void;
  count: number;
  pointed: Pointed | null;
  setPointed: (next: Pointed | null) => void;
  /** The point under a position in the plot box. */
  locate: (x: number, y: number) => number | null;
  anchor: (index: number) => Point;
  heading: (index: number) => string;
  rows: (index: number) => TooltipRow[];
  horizontal?: boolean;
  plotRef: RefObject<HTMLDivElement | null>;
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const text = useLabels('chart', defaultLabels, labels);
  const locale = useLocale();
  const rtl = useDirection() === 'rtl';
  const id = useId();
  const [asTable, setAsTable] = useState(false);
  const { width } = useElementSize(plotRef);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const index = pointed && pointed.index < count ? pointed.index : null;
  // The tooltip keeps its words and its place while it fades out.
  const [last, setLast] = useState<{ index: number | null; open: boolean; glides: boolean }>({ index: null, open: false, glides: false });
  if (index === null ? last.open : !last.open || last.index !== index) {
    setLast({ index: index ?? last.index, open: index !== null, glides: index !== null && last.open });
  }
  const told = index ?? (last.index !== null && last.index < count ? last.index : null);

  const point = (event: PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const next = locate(event.clientX - box.left, event.clientY - box.top);
    if (next === null) setPointed(null);
    else if (next !== pointed?.index || pointed.keyboard) setPointed({ index: next, keyboard: false });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape' && index !== null) {
      event.stopPropagation();
      setPointed(null);
      return;
    }
    // With Alt, Control or Command the key belongs to the browser.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    const by = event.key === forward || event.key === 'ArrowDown' ? 1 : event.key === back || event.key === 'ArrowUp' ? -1 : 0;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? count - 1
          : by
            ? index === null
              ? by > 0
                ? 0
                : count - 1
              : Math.min(count - 1, Math.max(0, index + by))
            : null;
    if (next === null || !count) return;
    event.preventDefault();
    setPointed({ index: next, keyboard: true });
    announce(listFormat(locale, { style: 'short', type: 'unit' }).format([heading(next), ...rows(next).map((row) => `${String(row.name)} ${String(row.value)}`)]));
  };

  const showTable = asTable && !loading && !empty;

  return (
    <div data-slot="graph" className={cn('flex w-full min-w-0 flex-col gap-2 [--chart-surface:var(--background)] in-data-[slot=card]:[--chart-surface:var(--card)]', className)} {...props}>
      {legend || tableToggle ? (
        <div className="flex min-h-8 items-start justify-between gap-3">
          {legend ? (
            <div data-slot="graph-legend" role="group" aria-label={text.series} className="flex min-w-0 flex-wrap gap-x-1">
              {legend.map((item) => {
                const off = hidden.has(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={!off}
                    onClick={() => toggle(item.key)}
                    className={cn(
                      'sn-press sn-focus sn-target relative flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-md border border-transparent px-2 text-xs hover:bg-accent',
                      off && 'text-muted-foreground line-through',
                    )}
                  >
                    <Swatch color={item.color} off={off} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <span />
          )}
          {tableToggle && !loading && !empty ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0 text-muted-foreground"
              // The name says what pressing does, so there is no pressed state to say as well.
              aria-label={showTable ? text.showChart : text.showTable}
              onClick={() => setAsTable(!asTable)}
            >
              <Swap value={showTable} effect="pop">
                {showTable ? <ChartColumnIcon /> : <TableIcon />}
              </Swap>
            </Button>
          ) : null}
        </div>
      ) : null}

      <div
        ref={plotRef}
        data-slot="graph-plot"
        // A table takes the place of the plot and keeps its height, so the page does not jump.
        className="relative w-full min-w-0"
        style={{ height }}
      >
        {loading ? (
          <div role="status" aria-label={text.loading} className="flex size-full items-end gap-(--cut,2px) overflow-clip rounded-lg motion-safe:animate-pulse">
            {[45, 70, 55, 85, 60, 75, 40, 65].map((share, at) => (
              <span key={at} className="flex-1 rounded-t-[4px] border border-transparent bg-secondary" style={{ height: `${share}%` }} />
            ))}
          </div>
        ) : empty ? (
          <div data-slot="graph-empty" className="grid size-full place-items-center rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">
            {text.empty}
          </div>
        ) : (
          <>
            <div
              data-slot="graph-surface"
              role="application"
              aria-label={label}
              aria-describedby={`${id}-hint`}
              tabIndex={showTable ? -1 : 0}
              dir="ltr"
              inert={showTable}
              onPointerMove={point}
              onPointerDown={point}
              // A finger lifts when it is done, the answer it asked for stays until focus moves on.
              onPointerLeave={(event) => event.pointerType !== 'touch' && !pointed?.keyboard && setPointed(null)}
              onBlur={() => setPointed(null)}
              onKeyDown={onKeyDown}
              className={cn('sn-focus absolute inset-0 touch-pan-y rounded-md text-xs focus-visible:outline-offset-4', rechartsLook, showTable && 'invisible')}
            >
              <div aria-hidden="true" className="size-full [&_svg]:overflow-visible [&_svg_*]:outline-none"> {/* lint-ok: outline - shapes are not focusable, the plot is */}
                {width > 0 ? children : null}
                {width > 0 ? overlay : null}
              </div>
              <GraphTooltip
                open={index !== null}
                glides={index !== null && last.glides && !pointed?.keyboard}
                anchor={told === null ? null : anchor(told)}
                bounds={{ width, height }}
                centred={horizontal}
              >
                {told === null ? null : <TooltipBody title={heading(told)} rows={rows(told)} />}
              </GraphTooltip>
            </div>
            <span id={`${id}-hint`} className="sr-only">
              {text.hint}
            </span>
          </>
        )}
        {!loading && !empty ? <DataTable caption={label} table={table} visible={showTable} /> : null}
      </div>
    </div>
  );
}

function GraphTooltip({
  open,
  glides,
  anchor,
  bounds,
  centred,
  children,
}: {
  open: boolean;
  /** Between two points it travels. Arriving, it is simply there. */
  glides: boolean;
  /** Where it hangs. While it fades out, where it last did. */
  anchor: Point | null;
  bounds: { width: number; height: number };
  centred: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementSize(ref);
  const place = anchor ?? { x: 0, y: 0 };

  const gap = 12;
  const side = place.clear ? place.clear + 8 : gap;
  const beside = place.x + side + size.width <= bounds.width ? place.x + side : place.x - side - size.width;
  const x = Math.max(0, Math.min(bounds.width - size.width, centred ? place.x - size.width / 2 : beside));
  const above = place.y - size.height - gap;
  const y = centred
    ? above >= -gap ? above : place.y + gap
    : Math.max(0, Math.min(bounds.height - size.height, place.y - size.height / 2));

  return (
    <div
      ref={ref}
      data-slot="graph-tooltip"
      data-open={open || undefined}
      dir="auto"
      className={cn(
        'pointer-events-none absolute top-0 left-0 z-10 grid w-max max-w-56 min-w-28 gap-1 px-3 py-2 text-xs opacity-0 data-open:opacity-100', // lint-ok: logical - placed by measured pixels, the same in both directions
        surface,
        glides ? '[transition:translate_var(--spring-press),opacity_100ms] motion-reduce:transition-[opacity]' : 'transition-opacity duration-100',
      )}
      style={{ translate: `${x}px ${y}px` }}
    >
      {children}
    </div>
  );
}

function DataTable({ caption, table, visible }: { caption: string; table: Frame; visible: boolean }) {
  return (
    <div
      data-slot="graph-table"
      // Scrolls when long, so it has to take focus to be scrolled by keyboard.
      {...(visible ? { tabIndex: 0, role: 'region', 'aria-label': caption } : null)}
      className={visible ? 'sn-focus absolute inset-0 overflow-auto rounded-lg bg-card' : 'sr-only'}
    >
      <table className="w-full border-collapse text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-card text-muted-foreground">
          <tr>
            {table.columns.map((column, at) => (
              <th key={at} scope="col" className={cn('px-3 py-2 font-medium', at ? 'text-end' : 'text-start')}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.key} className="border-t-2 border-background">
              <th scope="row" className="px-3 py-1.5 text-start font-normal">
                {row.head}
              </th>
              {row.cells.map((cell, at) => (
                <td key={at} className="px-3 py-1.5 text-end">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function useHidden(): [ReadonlySet<string>, (key: string) => void] {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  return [
    hidden,
    (key) =>
      setHidden((current) => {
        const next = new Set(current);
        if (!next.delete(key)) next.add(key);
        return next;
      }),
  ];
}

const numberOf = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

/* ---------------------------------------------------------------------------
 * Lines, areas and bars
 * ------------------------------------------------------------------------- */

export interface CartesianGraphProps extends GraphProps {
  /** One row per step along the axis. */
  data: readonly ChartDatum[];
  /** The field that names each row, for example `month`. ISO dates are written for the locale. */
  index: string;
  /** The fields to draw. Colours are given in this order and then stick to their series. */
  series: readonly (string | ChartSeries)[];
  /** Writes the names along the axis your own way. */
  formatIndex?: (value: string) => string;
  /** Extra Recharts elements, such as `<Recharts.ReferenceLine y={100} />`. */
  children?: ReactNode;
}

export interface LineGraphProps extends CartesianGraphProps {
  /**
   * The path between points.
   * @default 'smooth'
   */
  curve?: 'smooth' | 'straight' | 'step';
}

export interface AreaGraphProps extends LineGraphProps {
  /**
   * Piles the series on top of each other, so the top edge is the total.
   * @default false
   */
  stacked?: boolean;
}

export interface BarGraphProps extends CartesianGraphProps {
  /**
   * Piles the series in one bar with a cut between the pieces.
   * @default false
   */
  stacked?: boolean;
  /**
   * Bars lie down, with their names beside them. For long names.
   * @default false
   */
  horizontal?: boolean;
}

/**
 * For grid lines that are not drawn. Recharts works out their places all the same,
 * by measuring every name on the axis: with a thousand rows that takes seconds.
 */
const noLines = (): number[] => [];

const curves = { smooth: 'monotone', straight: 'linear', step: 'step' } as const;

function CartesianGraph({
  kind,
  data,
  index,
  series: given,
  formatIndex,
  format,
  height = 240,
  legend,
  curve = 'smooth',
  stacked = false,
  horizontal = false,
  labels,
  children,
  ...props
}: AreaGraphProps & BarGraphProps & { kind: 'line' | 'area' | 'bar' }) {
  const text = useLabels('chart', defaultLabels, labels);
  const locale = useLocale();
  const rtl = useDirection() === 'rtl';
  const series = useSeries(given);
  const [hidden, toggle] = useHidden();
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(plotRef);
  const name = useIndexFormat(formatIndex);
  const write = (value: number | null | undefined): string => (value === null || value === undefined ? '–' : numberFormat(locale, format).format(value));

  const shown = series.filter((item) => !hidden.has(item.key));
  const names = data.map((row) => String(row[index] ?? ''));
  const keys = keysOf(names);
  const count = data.length;
  const empty = !count || !series.length || data.every((row) => series.every((item) => numberOf(row[item.key]) === null));

  // What the axis has to hold: every value, or with stacks every pile.
  const extents = data.flatMap((row) => {
    const values = shown.map((item) => numberOf(row[item.key]) ?? 0);
    if (!stacked) return values;
    return [values.reduce((sum, value) => sum + Math.max(0, value), 0), values.reduce((sum, value) => sum + Math.min(0, value), 0)];
  });
  const low = Math.min(...extents, Infinity);
  const high = Math.max(...extents, -Infinity);
  // Lengths and filled shapes start at zero. A line may zoom in on values far from it.
  const floor = kind === 'line' && low > 0 && low > high * 0.5 ? low : Math.min(0, low);
  const ticks = niceScale(Number.isFinite(floor) ? floor : 0, Number.isFinite(high) ? Math.max(high, kind === 'bar' || kind === 'area' ? 0 : high) : 1);

  // Where each row belongs: bars stand in the middle of their share, points reach from end to end.
  const rowSize = 1 / Math.max(1, kind === 'bar' ? count : count - 1);
  const finals: Mark[] = data.map((row, at) => ({
    id: keys[at]!,
    at: kind === 'bar' ? (at + 0.5) * rowSize : count === 1 ? 0.5 : at * rowSize,
    size: rowSize,
    values: Object.fromEntries(series.map((item) => [item.key, numberOf(row[item.key])])),
  }));
  const gap = count > 20 ? 0.18 : 0.24;
  const solo = shown.length === 1 ? shown[0]! : null;
  const endLabels = kind === 'bar' && (horizontal ? solo !== null || stacked : solo !== null && count <= 8 && count > 0);
  const top = horizontal ? 0 : endLabels ? 20 : 8;
  const scene = useSpring<Scene>({ marks: finals, min: ticks[0]!, max: ticks.at(-1)!, gap, top }, (from, to) => planScene(from, to, kind === 'line'));
  const { min, max } = scene;
  const onScreen = new Map(scene.marks.map((mark) => [mark.id, mark]));
  /** A row as it is drawn right now. */
  const drawn = (at: number): Mark => {
    const final = finals[at]!;
    const mark = onScreen.get(final.id);
    return mark ? { ...mark, values: { ...final.values, ...mark.values } } : final;
  };
  // The places themselves are moving, not only the values.
  const zooming = scene.marks.length !== count || finals.some((final) => onScreen.get(final.id)?.at !== final.at);
  const rows = data.map((_, at) => ({ __i: at, __x: names[at], ...drawn(at).values }));
  // While the axis travels, a tick that has not fitted yet stays away.
  const slack = (max - min) * 0.001;
  const visibleTicks = ticks.filter((tick) => tick >= min - slack && tick <= max + slack);

  /* Geometry. It is all decided here, so the pointer layer and Recharts agree to the pixel. */
  const big = Math.max(Math.abs(ticks[0]!), Math.abs(ticks.at(-1)!)) >= 10_000;
  const tickFormat = numberFormat(locale, big ? { ...format, notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 } : format);
  const axisWidth = Math.max(...ticks.map((tick) => textWidth(tickFormat.format(tick)))) + 10;
  const nameWidth = Math.min(Math.round(width * 0.42) || 96, Math.max(...names.map((value) => textWidth(name(value))), 24) + 12);
  const pile = (at: number): number => shown.reduce((sum, item) => sum + (numberOf(data[at]?.[item.key]) ?? 0), 0);
  const valueWidth = endLabels && horizontal ? Math.max(...data.map((_, at) => textWidth(write(pile(at))))) + 8 : 0;

  const margin = horizontal
    ? { top: 0, bottom: 0, left: rtl ? valueWidth : 0, right: rtl ? 0 : valueWidth }
    : { top: scene.top, bottom: 0, left: rtl ? 8 : 0, right: rtl ? 0 : 8 };
  // Deep enough that the first name, which hangs past its point, clears the lowest number beside it.
  const axisHeight = horizontal ? 0 : 30;
  const sideWidth = horizontal ? nameWidth : axisWidth;
  const plot = {
    x: margin.left + (rtl ? 0 : sideWidth),
    y: margin.top,
    width: Math.max(0, width - margin.left - margin.right - sideWidth),
    height: height - margin.top - margin.bottom - axisHeight,
  };

  const pad = kind === 'bar' || horizontal ? 0 : 12;
  const along = horizontal ? plot.height : plot.width - pad * 2;
  const step = kind === 'bar' ? along / Math.max(1, count) : along / Math.max(1, count - 1);
  /** A share of the category axis as a place in the plot. */
  const spot = (share: number): number => {
    const from = share * along;
    if (horizontal) return plot.y + from;
    return rtl ? plot.x + plot.width - pad - from : plot.x + pad + from;
  };
  /** Where a row belongs, which is what the pointer and the tooltip go by. */
  const place = (at: number): number => spot(finals[at]!.at);
  const scale = (value: number): number => {
    const share = (value - min) / (max - min || 1);
    if (!horizontal) return plot.y + plot.height * (1 - share);
    return rtl ? plot.x + plot.width * (1 - share) : plot.x + plot.width * share;
  };
  /** The far end of every series of a row, and where its own piece begins. */
  const reaches = (mark: Mark, sign = kind === 'bar'): { item: Series; value: number; from: number }[] => {
    let up = 0;
    let down = 0;
    return shown.flatMap((item) => {
      const value = mark.values[item.key];
      if (value === null || value === undefined) return [];
      if (!stacked) return [{ item, value, from: 0 }];
      if (sign && value < 0) return [{ item, value: (down += value), from: down - value }];
      return [{ item, value: (up += value), from: up - value }];
    });
  };
  const tops = (at: number) => reaches(drawn(at), true);

  // While the axis zooms, marks reach past the plot and are cut at its edge, clear of the numbers.
  const clipId = `${useId().replaceAll(/[^\w-]/g, '')}-zoom`;
  const clip = zooming ? `url(#${clipId})` : undefined;
  // A line ends short of the plot, with room left for its round caps.
  const inset = Math.max(0, pad - 3);
  const clipBox = horizontal
    ? { x: 0, y: plot.y, width, height: plot.height }
    : { x: plot.x + inset, y: kind === 'bar' ? 0 : plot.y, width: Math.max(0, plot.width - inset * 2), height: kind === 'bar' ? plot.y + plot.height : plot.height };

  const thickest = horizontal ? 20 : 32;
  const beside = stacked ? 1 : Math.max(1, shown.length);
  /** How thick a bar is when its row has this share of the axis. */
  const thickness = (size: number, space: number): number => Math.max(0, Math.min(thickest, (size * along * (1 - space * 2) - (beside - 1) * 2) / beside));

  const active = pointed && pointed.index < count ? pointed.index : null;

  const tooltipRows = (at: number): TooltipRow[] => {
    const list: TooltipRow[] = shown.map((item) => ({ key: item.key, name: item.label, color: item.color, value: write(numberOf(data[at]?.[item.key])) }));
    if (stacked && shown.length > 1) list.push({ key: '__total', name: text.total, value: write(pile(at)) });
    return list;
  };

  /** One bar, or one piece of a pile. `at` is its row, unless it is on its way out. */
  const drawBar = (item: Series, mark: Mark, at: number | null, rect: { x: number; y: number; width: number; height: number }) => {
      const value = mark.values[item.key] ?? 0;
      let { x, y, width: w, height: h } = rect;
      if (w < 0) [x, w] = [x + w, -w];
      if (h < 0) [y, h] = [y + h, -h];
      if (!value || w < 0.5 || h < 0.5) return <g />;

      const same = shown.filter((other) => Math.sign(mark.values[other.key] ?? 0) === Math.sign(value));
      const first = !stacked || same[0]?.key === item.key;
      const last = !stacked || same.at(-1)?.key === item.key;
      // The data end is the far one: up, or towards the reading direction, mirrored below zero.
      const grows = value > 0 ? 1 : -1;
      const toRight = horizontal && (rtl ? -grows : grows) > 0;
      // A cut of 2px between stacked pieces, taken from the side that faces the baseline.
      if (!first) {
        const cut = Math.min(2, (horizontal ? w : h) - 0.5);
        if (horizontal) {
          w -= cut;
          if (toRight) x += cut;
        } else {
          h -= cut;
          if (grows < 0) y += cut;
        }
      }

      const loose = at !== null && active === at;
      const end = last ? Math.min(4, w / 2, h / 2) : 0;
      // Comes loose: all corners round and it leaves the baseline.
      const base = loose ? Math.min(4, w / 2, h / 2) : 0;
      const far = loose ? Math.min(4, w / 2, h / 2) : end;
      // Which corner of the rectangle is at the data end.
      const corners = horizontal
        ? toRight ? [base, far, far, base] : [far, base, base, far]
        : grows > 0 ? [far, far, base, base] : [base, base, far, far];
      const [tl, tr, br, bl] = corners as [number, number, number, number];
      const path = `M${x + tl},${y}H${x + w - tr}Q${x + w},${y} ${x + w},${y + tr}V${y + h - br}Q${x + w},${y + h} ${x + w - br},${y + h}H${x + bl}Q${x},${y + h} ${x},${y + h - bl}V${y + tl}Q${x},${y} ${x + tl},${y}Z`;

      // The neighbours make room, the chosen one lifts off its baseline.
      const give = at === null || active === null || loose ? 0 : (at < active ? -2 : 2) * (horizontal || !rtl ? 1 : -1);
      const lift = loose ? 2 * (horizontal ? (toRight ? 1 : -1) : -grows) : 0;
      return (
        <path
          key={`${mark.id}-${item.key}`}
          data-slot="graph-bar"
          data-active={loose || undefined}
          d={path}
          fill={item.color}
          // Forced colours: one series takes the reader's text colour. Several keep their own, or the legend would mean nothing.
          className={cn('[transition:translate_var(--spring-loose),opacity_120ms] motion-reduce:transition-[opacity] forced-colors:data-active:fill-[Highlight]', solo && 'forced-colors:fill-[CanvasText]')}
          style={{ translate: horizontal ? `${lift}px ${give}px` : `${give}px ${lift}px` }}
        />
      );
  };

  const barShape = (item: Series) =>
    function bar(shape: Recharts.BarShapeProps) {
      const at = (shape.payload as { __i: number }).__i;
      // Recharts takes new data one render late, so for that render it can ask for a row that has gone.
      if (at >= count) return <g />;
      const mark = drawn(at);
      const { x = 0, y = 0, width: w = 0, height: h = 0 } = shape;
      const rect = { x, y, width: w, height: h };
      if (!zooming) return drawBar(item, mark, at, rect);
      // Recharts knows where the bar belongs among its neighbours. That is carried along the zoom.
      const ratio = thickness(mark.size, scene.gap) / (thickness(rowSize, gap) || 1);
      const thick = Math.abs(horizontal ? h : w);
      const middle = (horizontal ? y + h / 2 : x + w / 2) - place(at);
      const start = spot(mark.at) + middle * ratio - (thick * ratio) / 2;
      return <g clipPath={clip}>{drawBar(item, mark, at, horizontal ? { ...rect, y: start, height: thick * ratio } : { ...rect, x: start, width: thick * ratio })}</g>;
    };

  // Rows on their way out are no longer Recharts' rows, so their bars are drawn here.
  const gone = zooming && kind === 'bar' ? scene.marks.filter((mark) => !finals.some((final) => final.id === mark.id)) : [];
  const leavingBars = gone.flatMap((mark) =>
    reaches(mark).map(({ item, value, from }) => {
      const thick = thickness(mark.size, scene.gap);
      const slot = stacked ? 0 : shown.indexOf(item);
      const start = spot(mark.at) + (slot - (beside - 1) / 2) * (thick + 2) - thick / 2;
      const base = scale(from);
      const reach = scale(value) - base;
      return drawBar(item, mark, null, horizontal ? { x: base, y: start, width: reach, height: thick } : { x: start, y: base, width: thick, height: reach });
    }),
  );

  /**
   * A line or an area while the axis zooms: its points come from the same map as
   * everything else, so the stroke is never stretched.
   */
  const zoomedCurve = (item: Series) =>
    function curveShape(shape: Recharts.CurveProps) {
      const ends = scene.marks.map((mark) => ({ x: spot(mark.at), end: reaches(mark, false).find((entry) => entry.item.key === item.key) }));
      const points = ends.map(({ x, end }) => ({ x, y: end ? scale(end.value) : null }));
      const common = { ...shape, points, clipPath: undefined };
      if (kind === 'line') {
        return (
          <g clipPath={clip}>
            <Recharts.Curve {...common} />
          </g>
        );
      }
      const floor = Math.min(max, Math.max(min, 0));
      const base = ends.map(({ x, end }) => ({ x, y: scale(end && stacked && shown[0]!.key !== item.key ? end.from : floor) }));
      return (
        <g clipPath={clip}>
          <Recharts.Curve {...common} baseLine={base} stroke="none" className="recharts-area-area" />
          <Recharts.Curve {...common} baseLine={undefined} id={undefined} fill="none" className="recharts-area-curve" />
        </g>
      );
    };

  const shared = { width, height, data: rows, margin, accessibilityLayer: false } as const;
  const grid = (
    <Recharts.CartesianGrid
      vertical={false}
      horizontal={!horizontal}
      verticalCoordinatesGenerator={noLines}
      horizontalCoordinatesGenerator={horizontal ? noLines : undefined}
      stroke="var(--border)"
    />
  );
  // No width: with one, Recharts measures every word it writes, to wrap it. The room is worked out above.
  const tickStyle = { fontSize: 12, fill: 'var(--muted-foreground)', width: undefined };
  const categories = {
    dataKey: '__x',
    tickLine: false,
    axisLine: false,
    tick: tickStyle,
    tickFormatter: (value: unknown) => name(value),
  } as const;
  const values = { type: 'number', domain: [min, max], ticks: visibleTicks, tickLine: false, axisLine: false, tick: tickStyle, allowDataOverflow: true, interval: 0 } as const;

  // Names at an even distance, counted back from the last one, which is the one people look for.
  // Recharts would leave out whichever does not fit, and measuring a thousand takes it most of a minute.
  const every = Math.max(1, Math.ceil((Math.max(0, ...names.map((value) => textWidth(name(value)))) + 8) / (step || 1)));
  const named = names.filter((_, at) => (count - 1 - at) % every === 0);

  const axes = horizontal ? (
    <>
      <Recharts.XAxis {...values} hide reversed={rtl} />
      <Recharts.YAxis
        {...categories}
        type="category"
        width={nameWidth}
        orientation={rtl ? 'right' : 'left'}
        interval={0}
        tickFormatter={(value: unknown) => {
          const full = name(value);
          const room = Math.floor((nameWidth - 12) / 6.6);
          return full.length > room ? `${full.slice(0, Math.max(1, room - 1))}…` : full;
        }}
      />
    </>
  ) : (
    <>
      <Recharts.XAxis {...categories} tickMargin={6} height={axisHeight} reversed={rtl} padding={kind === 'bar' ? undefined : { left: pad, right: pad }} ticks={named} interval={0} />
      <Recharts.YAxis {...values} width={axisWidth} orientation={rtl ? 'right' : 'left'} tickFormatter={(value: number) => tickFormat.format(value)} />
    </>
  );

  const marks = series.map((item) => {
    const common = { key: item.key, dataKey: item.key, isAnimationActive: false, hide: hidden.has(item.key) } as const;
    if (kind === 'bar') {
      const { key, ...rest } = common;
      return <Recharts.Bar key={key} {...rest} stackId={stacked ? 'pile' : undefined} fill={item.color} maxBarSize={horizontal ? 20 : 32} shape={barShape(item)} />;
    }
    const { key, ...rest } = common;
    const line = { ...rest, ...(zooming ? { shape: zoomedCurve(item) } : null), type: curves[curve], stroke: item.color, strokeWidth: 2, dot: count === 1 ? { r: 4, fill: item.color, strokeWidth: 0 } : false, activeDot: false, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
    return kind === 'area' ? (
      <Recharts.Area key={key} {...line} stackId={stacked ? 'pile' : undefined} fill={item.color} fillOpacity={stacked ? 0.22 : 0.1} />
    ) : (
      <Recharts.Line key={key} {...line} />
    );
  });

  const cut = zooming ? (
    <defs>
      <clipPath id={clipId}>
        <rect {...clipBox} />
      </clipPath>
    </defs>
  ) : null;

  const graph =
    kind === 'bar' ? (
      <Recharts.BarChart {...shared} layout={horizontal ? 'vertical' : 'horizontal'} barGap={2} barCategoryGap={count > 20 ? '18%' : '24%'} stackOffset="sign">
        {cut}
        {grid}
        {axes}
        {marks}
        {children}
      </Recharts.BarChart>
    ) : kind === 'area' ? (
      <Recharts.AreaChart {...shared}>
        {cut}
        {grid}
        {axes}
        {marks}
        {children}
      </Recharts.AreaChart>
    ) : (
      <Recharts.LineChart {...shared}>
        {cut}
        {grid}
        {axes}
        {marks}
        {children}
      </Recharts.LineChart>
    );

  // New names are exchanged, not stretched. Values that waited out a zoom come in the same way.
  const axis = horizontal ? 'yAxis' : 'xAxis';
  useFadeOnChange(plotRef, `.recharts-${axis}-tick-labels`, JSON.stringify(names));
  useFadeOnChange(plotRef, '[data-slot=graph-label]', String(zooming));

  /* Drawn over Recharts: the crosshair, the points on it, end points and the few labels worth having. */
  const overlay = (
    <svg width={width} height={height} className="pointer-events-none absolute inset-0">
      {kind !== 'bar' && active !== null ? (
        <line
          data-slot="graph-crosshair"
          x1={0}
          x2={0}
          y1={plot.y}
          y2={plot.y + plot.height}
          className={cn('stroke-input', !pointed?.keyboard && '[transition:translate_var(--spring-press)] motion-reduce:transition-none')}
          style={{ translate: `${place(active)}px 0px` }}
        />
      ) : null}
      {leavingBars.length ? <g clipPath={clip}>{leavingBars}</g> : null}
      {kind !== 'bar' && count > 1 ? (
        <g clipPath={clip}>
          {tops(count - 1).map(({ item, value }) => (
            <circle key={item.key} data-slot="graph-end" cx={spot(drawn(count - 1).at)} cy={scale(value)} r={4} fill={item.color} stroke="var(--chart-surface)" strokeWidth={2} />
          ))}
        </g>
      ) : null}
      {kind !== 'bar' && active !== null
        ? tops(active).map(({ item, value }) => (
            <circle
              key={item.key}
              data-slot="graph-point"
              r={5}
              fill={item.color}
              stroke="var(--chart-surface)"
              strokeWidth={2}
              className={cn(!pointed?.keyboard && '[transition:translate_var(--spring-press)] motion-reduce:transition-none')}
              style={{ translate: `${place(active)}px ${scale(value)}px` }}
            />
          ))
        : null}
      {endLabels && !zooming
        ? data.map((_, at) => {
            const total = pile(at);
            const reach = tops(at).reduce((far, { value }) => (total < 0 ? Math.min(far, value) : Math.max(far, value)), 0);
            const toRight = (total < 0) === rtl;
            const lifted = active === at ? 2 : 0;
            return horizontal ? (
              <text
                key={keys[at]}
                x={scale(reach) + (toRight ? 6 : -6)}
                y={place(at)}
                dominantBaseline="central"
                textAnchor={toRight ? 'start' : 'end'}
                data-slot="graph-label"
                className="fill-foreground font-medium"
              >
                {write(total)}
              </text>
            ) : step >= textWidth(write(total)) ? (
              <text
                key={keys[at]}
                x={place(at)}
                y={scale(reach) + (total < 0 ? 14 : -6)}
                textAnchor="middle"
                data-slot="graph-label"
                className="fill-foreground font-medium [transition:translate_var(--spring-loose)] motion-reduce:transition-none"
                style={{ translate: `0px ${total < 0 ? lifted : -lifted}px` }}
              >
                {write(total)}
              </text>
            ) : null;
          })
        : null}
    </svg>
  );

  return (
    <GraphFrame
      {...props}
      labels={labels}
      height={height}
      horizontal={horizontal}
      plotRef={plotRef}
      empty={empty}
      legend={(legend ?? series.length > 1) ? series : null}
      off={hidden}
      toggle={toggle}
      count={count}
      pointed={pointed}
      setPointed={setPointed}
      locate={(x, y) => {
        if (!count || !shown.length) return null;
        const from = horizontal ? y - plot.y : rtl ? plot.x + plot.width - pad - x : x - plot.x - pad;
        const at = kind === 'bar' ? Math.floor(from / step) : count === 1 ? 0 : Math.round(from / step);
        return Math.min(count - 1, Math.max(0, at));
      }}
      anchor={(at) => {
        const ends = tops(at).map(({ value }) => scale(value));
        if (horizontal) return { x: plot.x + plot.width / 2, y: place(at) - Math.min(step, 20) / 2 };
        // Bars are wide: the box stands beside the whole group, never over it.
        const group = kind === 'bar' ? Math.min(step * 0.76, stacked ? 32 : shown.length * 34) : 0;
        return { x: place(at), y: ends.length ? ends.reduce((sum, value) => sum + value, 0) / ends.length : plot.y + plot.height / 2, clear: group / 2 };
      }}
      heading={(at) => name(names[at])}
      rows={tooltipRows}
      table={{
        columns: [formatColumn(index), ...series.map((item) => item.label)],
        rows: data.map((row, at) => ({ key: `${at}`, head: name(names[at]), cells: series.map((item) => write(numberOf(row[item.key]))) })),
      }}
      overlay={overlay}
    >
      {graph}
    </GraphFrame>
  );
}

/** A field name as a column heading: `orderDate` reads as “Order date”. */
function formatColumn(key: string): string {
  const words = key.replaceAll(/([a-z])([A-Z])/g, '$1 $2').replaceAll(/[_-]+/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

/** How values change over time, one line for each series. */
function LineGraph(props: LineGraphProps) {
  return <CartesianGraph kind="line" {...props} />;
}

/** Like a line graph with the ground under it filled. Stack it to show parts of a total. */
function AreaGraph(props: AreaGraphProps) {
  return <CartesianGraph kind="area" {...props} />;
}

/** Compares amounts: side by side, stacked or lying down. */
function BarGraph(props: BarGraphProps) {
  return <CartesianGraph kind="bar" {...props} />;
}

/* ---------------------------------------------------------------------------
 * Donut
 * ------------------------------------------------------------------------- */

export interface DonutGraphProps extends GraphProps {
  /** One row per slice. */
  data: readonly ChartDatum[];
  /** The field that names each slice. */
  index: string;
  /** The field with the amount. */
  value: string;
  /** Under the total in the middle. */
  totalLabel?: string;
}

const BOX = 200;
const polar = (radius: number, angle: number): string => `${BOX / 2 + radius * Math.sin(angle)},${BOX / 2 - radius * Math.cos(angle)}`;

/** A slice with a cut on both sides. The round stroke that goes with it softens the corners. */
function slicePath(from: number, to: number, cut: boolean): string {
  const soften = 1.5;
  const outer = 98 - soften;
  const inner = 66 + soften;
  const gap = cut ? 1 + soften : 0;
  const sweep = Math.min(to - from, Math.PI * 2 - 0.0001);
  const side = (radius: number): number => Math.min(sweep / 2 - 0.001, Math.asin(gap / radius));
  const [o, i] = [Math.max(0, side(outer)), Math.max(0, side(inner))];
  const large = (span: number): number => (span > Math.PI ? 1 : 0);
  return [
    `M${polar(outer, from + o)}`,
    `A${outer},${outer} 0 ${large(sweep - 2 * o)} 1 ${polar(outer, from + sweep - o)}`,
    `L${polar(inner, from + sweep - i)}`,
    `A${inner},${inner} 0 ${large(sweep - 2 * i)} 0 ${polar(inner, from + i)}`,
    'Z',
  ].join('');
}

/** How a whole divides into parts. Beyond eight, the smallest are gathered as “Other”. */
function DonutGraph({
  data,
  index,
  value,
  totalLabel,
  format,
  height = 220,
  legend = true,
  labels,
  label,
  loading,
  tableToggle,
  className,
  ...props
}: DonutGraphProps) {
  const text = useLabels('chart', defaultLabels, labels);
  const locale = useLocale();
  const color = useSlots(data.map((row) => String(row[index] ?? '')));
  const [hidden, toggle] = useHidden();
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(plotRef);
  const write = (amount: number): string => numberFormat(locale, format).format(amount);
  const percent = numberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });

  let parts = data.map((row) => {
    const name = String(row[index] ?? '');
    return { key: name, label: name, color: color(name), amount: Math.max(0, numberOf(row[value]) ?? 0) };
  });
  if (parts.length > 8) {
    const smallest = new Set([...parts].sort((a, b) => b.amount - a.amount).slice(7));
    parts = [
      ...parts.filter((part) => !smallest.has(part)),
      { key: '__other', label: text.other, color: 'var(--input)', amount: [...smallest].reduce((sum, part) => sum + part.amount, 0) },
    ];
  }
  const shown = parts.filter((part) => !hidden.has(part.key) && part.amount > 0);
  const total = shown.reduce((sum, part) => sum + part.amount, 0);
  const current = useTween(Object.fromEntries(parts.map((part) => [part.key, hidden.has(part.key) ? 0 : part.amount])));
  const turning = parts.reduce((sum, part) => sum + (current[part.key] ?? 0), 0);

  let angle = 0;
  const slices = parts.map((part) => {
    const sweep = turning ? ((current[part.key] ?? 0) / turning) * Math.PI * 2 : 0;
    const slice = { ...part, from: angle, to: angle + sweep };
    angle += sweep;
    return slice;
  });
  const drawn = slices.filter((slice) => slice.to - slice.from > 0.001);
  const active = pointed ? shown[pointed.index] : undefined;
  const activeAt = active ? drawn.findIndex((slice) => slice.key === active.key) : -1;

  const size = Math.min(height, width || height);
  const centre = { x: width / 2, y: height / 2 };

  return (
    <div data-slot="donut-graph" className={cn('flex w-full min-w-0 flex-col gap-3', className)} {...props}>
      <GraphFrame
        label={label}
        loading={loading}
        tableToggle={tableToggle}
        labels={labels}
        height={height}
        horizontal
        plotRef={plotRef}
        empty={!data.length || parts.every((part) => !part.amount)}
        legend={null}
        off={hidden}
        toggle={toggle}
        count={shown.length}
        pointed={pointed}
        setPointed={setPointed}
        locate={(x, y) => {
          const dx = x - centre.x;
          const dy = y - centre.y;
          const distance = (Math.hypot(dx, dy) / size) * BOX;
          if (distance < 56 || distance > 106 || !total) return null;
          const at = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
          const hit = drawn.find((slice) => at >= slice.from && at < slice.to);
          const found = shown.findIndex((part) => part.key === hit?.key);
          return found < 0 ? null : found;
        }}
        // The middle of the ring already says what is pointed at, so no floating box is needed.
        anchor={() => ({ x: -9999, y: -9999 })}
        heading={(at) => shown[at]?.label ?? ''}
        rows={(at) => {
          const part = shown[at];
          return part ? [{ key: part.key, name: percent.format(part.amount / total), value: write(part.amount) }] : [];
        }}
        table={{
          columns: [formatColumn(index), formatColumn(value), '%'],
          rows: parts.map((part) => ({ key: part.key, head: part.label, cells: [write(part.amount), total && !hidden.has(part.key) ? percent.format(part.amount / total) : '–'] })),
        }}
        className="[&_[data-slot=graph-tooltip]]:hidden"
      >
        <svg viewBox={`0 0 ${BOX} ${BOX}`} width="100%" height={height}>
          {drawn.map((slice, at) => {
            const middle = (slice.from + slice.to) / 2;
            const loose = at === activeAt;
            // Neighbours turn a little away, so the loose slice has room.
            const away =
              activeAt < 0 || drawn.length < 3 || loose ? 0 : (at + 1) % drawn.length === activeAt ? -1.6 : (activeAt + 1) % drawn.length === at ? 1.6 : 0;
            return (
              <path
                key={slice.key}
                data-slot="graph-slice"
                data-active={loose || undefined}
                d={slicePath(slice.from, slice.to, drawn.length > 1)}
                fill={slice.color}
                stroke={slice.color}
                strokeWidth={3}
                strokeLinejoin="round"
                className="[transform-box:view-box] origin-center [transition:translate_var(--spring-loose),rotate_var(--spring-loose)] motion-reduce:transition-none forced-colors:data-active:fill-[Highlight] forced-colors:data-active:stroke-[Highlight]"
                style={{ translate: loose ? `${Math.sin(middle) * 4}px ${-Math.cos(middle) * 4}px` : '0px 0px', rotate: `${away}deg` }}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center text-center">
          <Swap value={active?.key ?? '__total'} effect="fade">
            <span className="text-xl font-semibold tracking-tight">{write(active ? active.amount : total)}</span>
          </Swap>
          <span className="max-w-28 truncate text-muted-foreground" dir="auto">
            {active ? `${active.label} · ${percent.format(active.amount / total)}` : (totalLabel ?? text.total)}
          </span>
        </div>
      </GraphFrame>
      {legend && !loading && parts.some((part) => part.amount) ? (
        <ul data-slot="graph-legend" className="grid w-full gap-(--cut,2px)">
          {parts.map((part) => {
            const off = hidden.has(part.key);
            const at = shown.findIndex((other) => other.key === part.key);
            return (
              <li key={part.key}>
                <button
                  type="button"
                  aria-pressed={!off}
                  onClick={() => {
                    setPointed(null);
                    toggle(part.key);
                  }}
                  onPointerEnter={(event) => event.pointerType !== 'touch' && at >= 0 && setPointed({ index: at, keyboard: false })}
                  onPointerLeave={() => setPointed(null)}
                  onFocus={(event) => at >= 0 && event.currentTarget.matches(':focus-visible') && setPointed({ index: at, keyboard: true })}
                  onBlur={() => setPointed(null)}
                  className={cn(
                    'sn-focus-inset flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-start text-sm transition-[background-color] duration-120 hover:bg-accent focus-visible:bg-accent pointer-coarse:min-h-11',
                    off && 'text-muted-foreground',
                  )}
                >
                  <Swatch color={part.color} off={off} />
                  <span className={cn('min-w-0 flex-1 truncate', off && 'line-through')}>{part.label}</span>
                  <span>{write(part.amount)}</span>
                  <span className="w-10 text-end text-muted-foreground">{off || !total ? '–' : percent.format(part.amount / total)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Radar
 * ------------------------------------------------------------------------- */

export interface RadarGraphProps extends GraphProps {
  /** One row per spoke. */
  data: readonly ChartDatum[];
  /** The field that names each spoke. */
  index: string;
  /** The fields to draw, one shape each. Two or three read well. */
  series: readonly (string | ChartSeries)[];
  /** The value at the rim. Leave it out for a round number above the data. */
  max?: number;
}

/** Compares a few things across several measures of the same scale. */
function RadarGraph({ data, index, series: given, max: fixed, format, height = 280, legend, labels, ...props }: RadarGraphProps) {
  const locale = useLocale();
  const series = useSeries(given);
  const [hidden, toggle] = useHidden();
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(plotRef);
  const write = (value: number | null): string => (value === null ? '–' : numberFormat(locale, format).format(value));
  const names = data.map((row) => String(row[index] ?? ''));
  const keys = keysOf(names);
  const count = data.length;
  const shown = series.filter((item) => !hidden.has(item.key));
  const top = fixed ?? niceScale(0, Math.max(1, ...data.flatMap((row) => series.map((item) => numberOf(row[item.key]) ?? 0)))).at(-1)!;

  const target: Record<string, number> = { max: top };
  data.forEach((row, at) => {
    for (const item of series) target[`${keys[at]}\u0000${item.key}`] = numberOf(row[item.key]) ?? 0;
  });
  const current = useTween(target);
  const rows = data.map((_, at) => {
    const row: Record<string, unknown> = { __x: names[at] };
    for (const item of series) row[item.key] = current[`${keys[at]}\u0000${item.key}`] ?? 0;
    return row;
  });

  const cx = width / 2;
  const cy = height / 2;
  // The names round the rim need room beside the web, up to a share of the width.
  const word = Math.max(...names.map(textWidth), 0) + 12;
  const radius = Math.max(24, Math.min(height / 2 - 24, width / 2 - Math.min(width * 0.28, word)));
  const turn = (at: number): number => (at / Math.max(1, count)) * Math.PI * 2;
  const on = (at: number, value: number): Point => {
    const length = (radius * value) / (current.max || 1);
    return { x: cx + Math.sin(turn(at)) * length, y: cy - Math.cos(turn(at)) * length };
  };
  const active = pointed && pointed.index < count ? pointed.index : null;

  return (
    <GraphFrame
      {...props}
      labels={labels}
      height={height}
      plotRef={plotRef}
      empty={!count || !series.length}
      legend={(legend ?? series.length > 1) ? series : null}
      off={hidden}
      toggle={toggle}
      count={count}
      pointed={pointed}
      setPointed={setPointed}
      locate={(x, y) => {
        if (!count || Math.hypot(x - cx, y - cy) > radius + 32) return null;
        const at = (Math.atan2(x - cx, cy - y) + Math.PI * 2) % (Math.PI * 2);
        return Math.round(at / ((Math.PI * 2) / count)) % count;
      }}
      anchor={(at) => on(at, current.max! * 0.7)}
      heading={(at) => names[at] ?? ''}
      rows={(at) => shown.map((item) => ({ key: item.key, name: item.label, color: item.color, value: write(numberOf(data[at]?.[item.key])) }))}
      table={{
        columns: [formatColumn(index), ...series.map((item) => item.label)],
        rows: data.map((row, at) => ({ key: `${at}`, head: names[at] ?? '', cells: series.map((item) => write(numberOf(row[item.key]))) })),
      }}
      overlay={
        <svg width={width} height={height} className="pointer-events-none absolute inset-0">
          {active !== null ? (
            <>
              <line x1={cx} y1={cy} x2={on(active, current.max!).x} y2={on(active, current.max!).y} className="stroke-input" />
              {shown.map((item) => {
                const at = on(active, current[`${keys[active]}\u0000${item.key}`] ?? 0);
                return (
                  <circle
                    key={item.key}
                    data-slot="graph-point"
                    r={5}
                    fill={item.color}
                    stroke="var(--chart-surface)"
                    strokeWidth={2}
                    className={cn(!pointed?.keyboard && '[transition:translate_var(--spring-press)] motion-reduce:transition-none')}
                    style={{ translate: `${at.x}px ${at.y}px` }}
                  />
                );
              })}
            </>
          ) : null}
        </svg>
      }
    >
      <Recharts.RadarChart width={width} height={height} data={rows} cx={cx} cy={cy} outerRadius={radius} accessibilityLayer={false}>
        <Recharts.PolarGrid stroke="var(--border)" />
        <Recharts.PolarAngleAxis dataKey="__x" tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
        <Recharts.PolarRadiusAxis domain={[0, current.max!]} tick={false} axisLine={false} allowDataOverflow />
        {series.map((item) => (
          <Recharts.Radar
            key={item.key}
            dataKey={item.key}
            hide={hidden.has(item.key)}
            stroke={item.color}
            strokeWidth={2}
            strokeLinejoin="round"
            fill={item.color}
            fillOpacity={0.1}
            isAnimationActive={false}
          />
        ))}
      </Recharts.RadarChart>
    </GraphFrame>
  );
}

/* ---------------------------------------------------------------------------
 * Scatter
 * ------------------------------------------------------------------------- */

export interface ScatterGraphProps extends GraphProps {
  /** One row per point. */
  data: readonly ChartDatum[];
  /** The field with the number along the bottom. */
  x: string;
  /** The field with the number up the side. */
  y: string;
  /** The field that names a point, shown in the tooltip and the table. */
  index?: string;
  /** The field that sorts points into coloured groups. Three at most stay easy to tell apart. */
  group?: string;
  /** Name of the bottom number. The field name when you leave it out. */
  xLabel?: string;
  /** Name of the side number. The field name when you leave it out. */
  yLabel?: string;
  /** How to write the bottom numbers. `format` writes the side ones. */
  xFormat?: Intl.NumberFormatOptions;
}

/** Shows whether two numbers move together. */
function ScatterGraph({ data, x, y, index, group, xLabel, yLabel, format, xFormat, height = 280, legend, labels, ...props }: ScatterGraphProps) {
  const locale = useLocale();
  const rtl = useDirection() === 'rtl';
  const colorOf = useSlots(group ? [...new Set(data.map((row) => String(row[group] ?? '')))] : ['']);
  const [hidden, toggle] = useHidden();
  const [pointed, setPointed] = useState<Pointed | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(plotRef);
  const writeX = (value: number): string => numberFormat(locale, xFormat).format(value);
  const writeY = (value: number): string => numberFormat(locale, format).format(value);
  const acrossName = xLabel ?? formatColumn(x);
  const upName = yLabel ?? formatColumn(y);

  const ids = keysOf(data.map((row, at) => (index ? String(row[index] ?? at) : String(at))));
  const all = data
    .flatMap((row, at) => {
      const across = numberOf(row[x]);
      const up = numberOf(row[y]);
      if (across === null || up === null) return [];
      const kind = group ? String(row[group] ?? '') : '';
      return [{ id: ids[at]!, name: index ? String(row[index] ?? '') : '', kind, across, up }];
    })
    .sort((a, b) => a.across - b.across || a.up - b.up);
  const groups = [...new Set(data.map((row) => (group ? String(row[group] ?? '') : '')))];
  const points = all.filter((point) => !hidden.has(point.kind));

  const xTicks = niceScale(Math.min(...all.map((point) => point.across), Infinity) || 0, Math.max(...all.map((point) => point.across), 0), 4);
  const yTicks = niceScale(Math.min(...all.map((point) => point.up), Infinity) || 0, Math.max(...all.map((point) => point.up), 0), 4);
  // The axes travel with the points, or every point would jump when the scale changes.
  const target: Record<string, number> = { left: xTicks[0]!, right: xTicks.at(-1)!, low: yTicks[0]!, high: yTicks.at(-1)! };
  for (const point of all) {
    target[`x\u0000${point.id}`] = point.across;
    target[`y\u0000${point.id}`] = point.up;
  }
  const current = useTween(target);
  const left = current.left!;
  const right = current.right!;
  const low = current.low!;
  const high = current.high!;
  const within = (ticks: number[], from: number, to: number): number[] => ticks.filter((tick) => tick >= from - (to - from) * 0.001 && tick <= to + (to - from) * 0.001);

  const axisWidth = Math.max(...yTicks.map((tick) => textWidth(writeY(tick)))) + 10;
  const margin = { top: 20, bottom: 18, left: rtl ? 12 : 0, right: rtl ? 0 : 12 };
  const plot = { x: margin.left + (rtl ? 0 : axisWidth), y: margin.top, width: Math.max(0, width - 12 - axisWidth), height: height - margin.top - margin.bottom - 24 };
  const at = (across: number, up: number): Point => {
    const share = (across - left) / (right - left || 1);
    return {
      x: plot.x + plot.width * (rtl ? 1 - share : share),
      y: plot.y + plot.height * (1 - (up - low) / (high - low || 1)),
    };
  };
  const active = pointed ? points[pointed.index] : undefined;
  const spot = active ? at(active.across, active.up) : null;
  const tick = { fontSize: 12, fill: 'var(--muted-foreground)', width: undefined };

  return (
    <GraphFrame
      {...props}
      labels={labels}
      height={height}
      plotRef={plotRef}
      horizontal
      empty={!all.length}
      legend={(legend ?? groups.length > 1) ? groups.map((kind) => ({ key: kind, label: kind, color: colorOf(kind) })) : null}
      off={hidden}
      toggle={(key) => {
        setPointed(null);
        toggle(key);
      }}
      count={points.length}
      pointed={pointed}
      setPointed={setPointed}
      locate={(px, py) => {
        let best: number | null = null;
        let reach = 32;
        points.forEach((point, i) => {
          const spot = at(point.across, point.up);
          const distance = Math.hypot(spot.x - px, spot.y - py);
          if (distance < reach) [best, reach] = [i, distance];
        });
        return best;
      }}
      anchor={(i) => (points[i] ? at(points[i].across, points[i].up) : { x: 0, y: 0 })}
      heading={(i) => points[i]?.name || points[i]?.kind || ''}
      rows={(i) => {
        const point = points[i];
        if (!point) return [];
        return [
          { key: 'x', name: acrossName, value: writeX(point.across) },
          { key: 'y', name: upName, value: writeY(point.up) },
        ];
      }}
      table={{
        columns: [index ? formatColumn(index) : '#', ...(group ? [formatColumn(group)] : []), acrossName, upName],
        rows: all.map((point, i) => ({ key: `${i}`, head: point.name || String(i + 1), cells: [...(group ? [point.kind] : []), writeX(point.across), writeY(point.up)] })),
      }}
      overlay={
        <svg width={width} height={height} className="pointer-events-none absolute inset-0 fill-muted-foreground">
          {/* Both axes are named: two numbers cannot be told apart by their place alone. */}
          <text x={rtl ? width : 0} y={10} textAnchor={rtl ? 'end' : 'start'}>
            {upName}
          </text>
          <text x={rtl ? plot.x : plot.x + plot.width} y={height - 2} textAnchor={rtl ? 'start' : 'end'}>
            {acrossName}
          </text>
          {spot ? (
            <>
              <line x1={spot.x} x2={spot.x} y1={spot.y} y2={plot.y + plot.height} className="stroke-input" />
              <line x1={spot.x} x2={rtl ? plot.x + plot.width : plot.x} y1={spot.y} y2={spot.y} className="stroke-input" />
            </>
          ) : null}
          {points.map((point) => {
            const place = at(current[`x\u0000${point.id}`] ?? point.across, current[`y\u0000${point.id}`] ?? point.up);
            const loose = active?.id === point.id;
            return (
              <g key={point.id} style={{ translate: `${place.x}px ${place.y}px` }}>
                <circle
                  data-slot="graph-point"
                  data-active={loose || undefined}
                  r={4}
                  fill={colorOf(point.kind)}
                  stroke="var(--chart-surface)"
                  strokeWidth={2}
                  className={cn('[paint-order:stroke] [transition:scale_var(--spring-loose)] motion-reduce:transition-none forced-colors:data-active:fill-[Highlight]', groups.length < 2 && 'forced-colors:fill-[CanvasText]')}
                  style={{ scale: loose ? '1.75' : '1' }}
                />
              </g>
            );
          })}
        </svg>
      }
    >
      <Recharts.ScatterChart width={width} height={height} margin={margin} accessibilityLayer={false}>
        <Recharts.CartesianGrid vertical={false} verticalCoordinatesGenerator={noLines} stroke="var(--border)" />
        <Recharts.XAxis type="number" dataKey="across" domain={[left, right]} ticks={within(xTicks, left, right)} allowDataOverflow height={24} reversed={rtl} tickLine={false} axisLine={false} tick={tick} tickFormatter={writeX} />
        <Recharts.YAxis type="number" dataKey="up" domain={[low, high]} ticks={within(yTicks, low, high)} allowDataOverflow width={axisWidth} orientation={rtl ? 'right' : 'left'} tickLine={false} axisLine={false} tick={tick} tickFormatter={writeY} interval={0} />
        {/* The dots are drawn above, so they can move and grow. This only sets up the axes. */}
        <Recharts.Scatter data={points} shape={() => <g />} isAnimationActive={false} />
      </Recharts.ScatterChart>
    </GraphFrame>
  );
}

export {
  AreaGraph,
  BarGraph,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  DonutGraph,
  LineGraph,
  RadarGraph,
  ScatterGraph,
};
