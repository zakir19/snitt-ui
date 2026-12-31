'use client';

import { TriangleAlertIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel, type Label } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { Checkbox } from '../checkbox/checkbox.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import { StatusIcon } from '../status-icon/status-icon.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = defineLabels({
  view: 'Show',
  now: 'Now',
  after: 'After',
  change: 'from {before} to {after}',
  stays: 'Stays as it is',
  all: 'Show all {count}',
  fewer: 'Show fewer',
  apply: { one: 'Change {count} item', other: 'Change {count} items' },
  applied: { one: '{count} item changed', other: '{count} items changed' },
  kept: { one: '{count} left as it was', other: '{count} left as they were' },
  nothing: 'Nothing to change',
  failed: 'That did not work, and nothing was changed. Try again.',
});

export type DryRunLabels = typeof defaultLabels;

export interface DryRunChange {
  id: string;
  /** What changes: a product, a customer, a setting. */
  name: string;
  /** What it is now. */
  before: string | number;
  /** What it will be. */
  after: string | number;
  /** Why someone should look at this one: “Half the usual price”. Flagged ones come first. */
  flag?: string;
}

export interface DryRunProps extends Omit<ComponentProps<'div'>, 'title' | 'defaultValue' | 'onChange' | 'children'> {
  /** What this is about, in a few words. */
  title: ReactNode;
  /** Everything that would change. */
  changes: readonly DryRunChange[];
  /** How to write the numbers, for example `{ style: 'currency', currency: 'SEK' }`. */
  format?: Intl.NumberFormatOptions;
  /** The ids that will be changed, when you keep them. */
  value?: readonly string[];
  /** The ids that will be changed at first. All of them when you leave it out. */
  defaultValue?: readonly string[];
  /** Called when one is taken out or put back in. */
  onValueChange?: (value: readonly string[]) => void;
  /** Makes the changes for real. Return a promise and the button waits for it. */
  onApply?: (ids: string[]) => void | Promise<unknown>;
  /**
   * It has been done already, for a saved conversation.
   * @default false
   */
  defaultApplied?: boolean;
  /**
   * How many rows are shown before “Show all”.
   * @default 6
   */
  limit?: number;
  /** Replaces the built-in texts. Name what you change in `apply` and `applied`: “Change {count} prices”. */
  labels?: Partial<DryRunLabels>;
}

/** What an agent is about to change, before it does. Look at now and after, and take out what should stay. */
function DryRun({
  title,
  changes,
  format,
  value: controlled,
  defaultValue,
  onValueChange,
  onApply,
  defaultApplied = false,
  limit = 6,
  labels: own,
  className,
  ...props
}: DryRunProps) {
  const labels = useLabels('dry-run', defaultLabels, own);
  const locale = useLocale();
  const id = useId();
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlled,
    defaultValue: defaultValue ?? changes.map((change) => change.id),
    onChange: onValueChange,
  });
  const [view, setView] = useState<'now' | 'after'>('after');
  const [all, setAll] = useState(false);
  const [phase, setPhase] = useState<'open' | 'pending' | 'failed' | 'applied'>(defaultApplied ? 'applied' : 'open');
  const root = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  const chosen = changes.filter((change) => value.includes(change.id)).map((change) => change.id);
  const ranked = [...changes.filter((change) => change.flag), ...changes.filter((change) => !change.flag)];
  const rows = all ? ranked : ranked.slice(0, limit);
  const say = (label: Label, count: number): string => fillLabel(locale, label, { count });
  const write = (amount: string | number): string => (typeof amount === 'number' ? numberFormat(locale, format).format(amount) : amount);
  const receipt = `${say(labels.applied, chosen.length)}${chosen.length < changes.length ? `. ${say(labels.kept, changes.length - chosen.length)}` : ''}`;

  useEffect(() => {
    prepareAnnouncer();
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const apply = (): void => {
    if (phase === 'pending' || !chosen.length) return;
    const finish = (): void => {
      setPhase('applied');
      announce(receipt);
      // The button is about to go, so focus moves to what is left.
      root.current?.focus({ preventScroll: true });
    };
    const fail = (): void => {
      setPhase('failed');
      announce(String(labels.failed), 'assertive');
    };
    try {
      const result = onApply?.(chosen);
      if (!(result instanceof Promise)) return finish();
      setPhase('pending');
      result.then(
        () => alive.current && finish(),
        () => alive.current && fail(),
      );
    } catch {
      fail();
    }
  };

  const difference = ({ before, after }: DryRunChange): string | undefined =>
    typeof before === 'number' && typeof after === 'number' && before
      ? numberFormat(locale, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 0 }).format((after - before) / Math.abs(before))
      : undefined;

  return (
    <div
      ref={root}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}title`}
      data-slot="dry-run"
      data-phase={phase}
      data-view={view}
      className={cn('sn-focus w-full min-w-0 rounded-xl text-sm', className)}
      {...props}
    >
      <AutoHeight>
        <div className="sn-cut-y *:border *:border-transparent *:bg-block">
          <div data-slot="dry-run-header" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3.5 py-2.5">
            {phase === 'applied' ? <StatusIcon status="success" /> : null}
            <div className="min-w-0 flex-1 basis-40">
              <p id={`${id}title`} className="font-medium wrap-anywhere">
                {title}
              </p>
              {phase === 'applied' ? <p className="text-muted-foreground">{receipt}</p> : null}
            </div>
            {phase === 'applied' ? null : (
              <SegmentedControl size="sm" aria-label={String(labels.view)} value={view} onValueChange={(next) => setView(next === 'now' ? 'now' : 'after')}>
                <SegmentedControlItem value="now">{String(labels.now)}</SegmentedControlItem>
                <SegmentedControlItem value="after">{String(labels.after)}</SegmentedControlItem>
              </SegmentedControl>
            )}
          </div>

          {phase === 'applied' ? null : (
            <ul aria-labelledby={`${id}title`} data-slot="dry-run-list" className="py-1">
              {rows.map((change) => {
                const goes = chosen.includes(change.id);
                const shown = goes && view === 'after' ? change.after : change.before;
                const percent = difference(change);
                return (
                  <li key={change.id} data-slot="dry-run-change" data-goes={goes || undefined}>
                    <label className="relative flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-1.5 hover:bg-block-hover has-disabled:cursor-not-allowed">
                      <Checkbox
                        checked={goes}
                        disabled={phase === 'pending'}
                        onCheckedChange={(on) => setValue(on ? changes.map((item) => item.id).filter((item) => item === change.id || value.includes(item)) : value.filter((item) => item !== change.id))}
                      />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block wrap-anywhere transition-colors duration-150', !goes && 'text-muted-foreground')}>{change.name}</span>
                        {change.flag ? (
                          <span className="flex items-start gap-1.5 text-warning-ink">
                            <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                            {change.flag}
                          </span>
                        ) : null}
                      </span>
                      <span className="sr-only">{goes ? fillLabel(locale, labels.change, { before: write(change.before), after: write(change.after) }) : String(labels.stays)}</span>
                      <span aria-hidden="true" className={cn('text-end tabular-nums', !goes && 'text-muted-foreground')}>
                        <span className={cn('block transition-colors duration-150', goes && view === 'after' && 'font-medium')}>
                          {typeof shown === 'number' ? (
                            <NumberTicker value={shown} format={format} />
                          ) : (
                            <Swap value={shown} direction={view === 'after' ? 'up' : 'down'}>
                              {shown}
                            </Swap>
                          )}
                        </span>
                        {percent ? (
                          <span className="block text-xs text-muted-foreground">
                            <Swap value={`${goes} ${view}`}>{goes && view === 'after' ? <bdi>{percent}</bdi> : goes ? String(labels.now) : String(labels.stays)}</Swap>
                          </span>
                        ) : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {phase === 'applied' ? null : (
            <div data-slot="dry-run-actions" className="flex flex-wrap items-center gap-2 rounded-xl px-3.5 py-2.5">
              {changes.length > limit ? (
                <Button variant="ghost" size="sm" className="-ms-2.5" aria-expanded={all} onClick={() => setAll(!all)}>
                  {all ? String(labels.fewer) : say(labels.all, changes.length)}
                </Button>
              ) : null}
              {phase === 'failed' ? <p className="min-w-0 flex-1 basis-48 text-destructive-ink">{String(labels.failed)}</p> : null}
              <Button size="sm" className="ms-auto" loading={phase === 'pending'} disabled={!chosen.length} onClick={apply}>
                <Swap value={chosen.length}>{chosen.length ? say(labels.apply, chosen.length) : String(labels.nothing)}</Swap>
              </Button>
            </div>
          )}
        </div>
      </AutoHeight>
    </div>
  );
}

export { DryRun };
