'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { defineLabels } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
  type ComboboxSize,
} from '../combobox/combobox.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import { Swap } from '../swap/swap.tsx';

export interface ModelEffort {
  value: string;
  label?: string;
}

/** One model, described by your app. Nothing about any model is built in. */
export interface Model {
  id: string;
  name: string;
  /** Models with the same provider are listed together under it. */
  provider?: string;
  description?: string;
  /** A few words for what it can do, such as “Vision” or “Tools”. */
  abilities?: readonly string[];
  /** How much it can read, written the way you want it shown. */
  context?: string;
  /** What it costs, written the way you want it shown. */
  price?: string;
  /** Effort levels for this model. An empty list means it has none. */
  efforts?: readonly (string | ModelEffort)[];
  /** The effort used until someone picks one. The middle level without it. */
  defaultEffort?: string;
  disabled?: boolean;
}

const defaultLabels = defineLabels({
  model: 'Model',
  placeholder: 'Choose a model',
  search: 'Search models',
  empty: 'No model matches.',
  none: 'No models to choose from.',
  recent: 'Recent',
  other: 'Other models',
  effort: 'Effort',
});

export type ModelPickerLabels = typeof defaultLabels;

interface Group {
  value: string;
  items: Model[];
}

/** Recent ones first, then by provider in the order the models came in. A model is listed once. */
function groupsOf(models: readonly Model[], recent: readonly string[], labels: ModelPickerLabels): Group[] {
  const latest = recent.flatMap((id) => models.find((model) => model.id === id) ?? []);
  const groups = new Map<string, Model[]>();
  if (latest.length) groups.set(labels.recent, latest);
  for (const model of models) {
    if (latest.includes(model)) continue;
    const key = model.provider ?? labels.other;
    const group = groups.get(key) ?? [];
    group.push(model);
    groups.set(key, group);
  }
  return [...groups].map(([value, items]) => ({ value, items }));
}

/** Every word typed has to be somewhere in what the row says. */
function matches(model: Model, query: string): boolean {
  const text = [model.name, model.provider, model.description, model.context, model.price, ...(model.abilities ?? [])]
    .join(' ')
    .toLocaleLowerCase();
  return query
    .toLocaleLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

const effortsOf = (model: Model | undefined, shared: readonly (string | ModelEffort)[]): Required<ModelEffort>[] =>
  (model ? (model.efforts ?? shared) : []).map((level) =>
    typeof level === 'string' ? { value: level, label: level } : { value: level.value, label: level.label ?? level.value },
  );

/** How hard it will think, in pieces: one for each level. */
function Meter({ level, of }: { level: number; of: number }) {
  return (
    <span aria-hidden="true" data-slot="model-picker-meter" className="flex h-3 shrink-0 items-end gap-px rtl:-scale-x-100">
      {Array.from({ length: of }, (_, index) => (
        <span
          key={index}
          data-on={index <= level || undefined}
          className="w-[3px] origin-bottom scale-y-75 rounded-[1px] bg-input transition-[background-color,scale] duration-200 ease-snap data-on:scale-y-100 data-on:bg-foreground motion-reduce:scale-y-100 forced-colors:border forced-colors:border-[CanvasText] forced-colors:data-on:bg-[CanvasText]"
          style={{ height: `${((index + 1) / of) * 100}%`, minHeight: 4, transitionDelay: `${index * 25}ms` }}
        />
      ))}
    </span>
  );
}

function Row({ model }: { model: Model }) {
  const details = model.abilities?.length || model.context;
  return (
    <ComboboxItem value={model} disabled={model.disabled} className="items-start py-2">
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex min-w-0 items-baseline gap-3">
          <span className="min-w-0 flex-1 font-medium wrap-anywhere">{model.name}</span>
          {model.price ? (
            <span dir="auto" className="shrink-0 text-xs text-muted-foreground tabular-nums in-data-highlighted:text-accent-foreground">
              {model.price}
            </span>
          ) : null}
        </span>
        {model.description ? (
          <span className="text-xs leading-4 text-muted-foreground wrap-anywhere in-data-highlighted:text-accent-foreground">
            {model.description}
          </span>
        ) : null}
        {details ? (
          <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-1 text-xs leading-4 text-muted-foreground in-data-highlighted:text-accent-foreground">
            {model.abilities?.map((ability) => (
              <span key={ability} className="rounded-sm border border-border px-1.5 in-data-highlighted:border-accent-foreground/25 forced-colors:border-[CanvasText]">
                {ability}
              </span>
            ))}
            {model.context ? (
              <span dir="auto" className="ms-auto ps-2 tabular-nums">
                {model.context}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
    </ComboboxItem>
  );
}

export interface ModelPickerProps {
  /** The models to offer. */
  models: readonly Model[];
  /** The `id` of the chosen model, when you control it. */
  value?: string | null;
  /** The `id` chosen at first. */
  defaultValue?: string;
  /** Called with the new model’s `id`, and the model. */
  onValueChange?: (id: string, model: Model) => void;
  /** Effort levels for models that do not list their own. Without any, there is no effort control. */
  efforts?: readonly (string | ModelEffort)[];
  /** The chosen effort level, when you control it. */
  effort?: string;
  /** The effort level at first. */
  defaultEffort?: string;
  /** Called with the new effort level. */
  onEffortChange?: (effort: string) => void;
  /** The `id`s used lately, newest first, when you keep them. */
  recent?: readonly string[];
  /** The recent ones at first. */
  defaultRecent?: readonly string[];
  /** Called when a choice changes the list of recent ones, so you can save it. */
  onRecentChange?: (ids: readonly string[]) => void;
  /**
   * How many recent models are listed on top. `0` turns the group off.
   * @default 3
   */
  maxRecent?: number;
  /**
   * Height of the button.
   * @default 'default'
   */
  size?: ComboboxSize;
  /** The name under which the model’s `id` is sent with a form. */
  name?: string;
  /**
   * Stops the choice from being changed.
   * @default false
   */
  disabled?: boolean;
  /** Where the list lines up with the button. */
  align?: 'start' | 'center' | 'end';
  /** Which side of the button the list opens on. */
  side?: 'top' | 'bottom';
  /** Replaces the built-in texts. */
  labels?: Partial<ModelPickerLabels>;
  /** Goes on the button. */
  className?: string;
  /** Extra lines at the foot of the list, such as a link to the price list. */
  children?: ReactNode;
}

const NONE: readonly string[] = [];

/** Chooses which model answers, and how hard it thinks. */
function ModelPicker({
  models,
  value: valueProp,
  defaultValue,
  onValueChange,
  efforts = NONE,
  effort: effortProp,
  defaultEffort,
  onEffortChange,
  recent: recentProp,
  defaultRecent = NONE,
  onRecentChange,
  maxRecent = 3,
  size,
  name,
  disabled,
  align = 'start',
  side = 'bottom',
  labels: own,
  className,
  children,
}: ModelPickerProps) {
  const labels = useLabels('model-picker', defaultLabels, own);
  const [id, setId] = useControllableState<string | null>({ value: valueProp, defaultValue: defaultValue ?? null });
  const [recent, setRecent] = useControllableState({ value: recentProp, defaultValue: defaultRecent, onChange: onRecentChange });
  const [effort, setEffort] = useControllableState<string | null>({
    value: effortProp,
    defaultValue: defaultEffort ?? null,
    onChange: (next) => next !== null && onEffortChange?.(next),
  });
  const [open, setOpen] = useState(false);
  // The list keeps its order while it is open, so a choice never moves under the pointer.
  const [listed, setListed] = useState(recent);
  const groups = useMemo(
    () => groupsOf(models, (open ? listed : recent).slice(0, maxRecent), labels),
    [models, open, listed, recent, maxRecent, labels],
  );

  const model = models.find((item) => item.id === id);
  const levels = effortsOf(model, efforts);
  const fallback = levels.find((level) => level.value === model?.defaultEffort) ?? levels[Math.floor((levels.length - 1) / 2)];
  const chosen = levels.find((level) => level.value === effort) ?? fallback;
  const at = chosen ? levels.findIndex((level) => level.value === chosen.value) : -1;
  // Which way the word rolls: up for more, down for less.
  const [last, setLast] = useState<{ at: number; direction: 'up' | 'down' }>({ at, direction: 'up' });
  if (last.at !== at) setLast({ at, direction: at > last.at ? 'up' : 'down' });

  return (
    <Combobox
      items={groups}
      value={model ?? null}
      name={name}
      disabled={disabled}
      open={open}
      onOpenChange={(next) => {
        if (next) setListed(recent);
        setOpen(next);
      }}
      itemToStringLabel={(item: Model) => item.name}
      itemToStringValue={(item: Model) => item.id}
      isItemEqualToValue={(item: Model, other: Model) => item.id === other.id}
      filter={(item: Model, query: string) => matches(item, query)}
      onValueChange={(next: Model | null) => {
        if (!next) return;
        setId(next.id);
        setRecent([next.id, ...recent.filter((used) => used !== next.id)].slice(0, Math.max(maxRecent, 0)));
        onValueChange?.(next.id, next);
      }}
    >
      <ComboboxTrigger
        size={size}
        aria-label={labels.model}
        data-placeholder={model ? undefined : ''}
        className={cn('w-fit max-w-full *:data-[slot=combobox-trigger-value]:flex *:data-[slot=combobox-trigger-value]:items-center *:data-[slot=combobox-trigger-value]:gap-2', className)}
      >
        <span data-slot="model-picker-name" className="min-w-0 truncate">
          {model ? model.name : labels.placeholder}
        </span>
        {chosen ? (
          <span data-slot="model-picker-effort" className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <Meter level={at} of={levels.length} />
            <span className="sr-only">{labels.effort}: </span>
            <Swap value={chosen.value} direction={last.direction}>
              {chosen.label}
            </Swap>
          </span>
        ) : null}
      </ComboboxTrigger>
      <ComboboxContent align={align} side={side} className="w-80 [&>div]:scroll-pb-14">
        <ComboboxInput aria-label={labels.search} placeholder={labels.search} />
        <ComboboxEmpty>{models.length ? labels.empty : labels.none}</ComboboxEmpty>
        <ComboboxList>
          {(group: Group) => (
            <ComboboxGroup key={group.value} items={group.items}>
              <ComboboxLabel>{group.value}</ComboboxLabel>
              <ComboboxCollection>{(item: Model) => <Row key={item.id} model={item} />}</ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
        {levels.length || children ? (
          <div data-slot="model-picker-footer" className="sticky bottom-0 z-10 bg-popover">
            <div aria-hidden="true" className="sn-slice" />
            {levels.length && chosen ? (
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                // The list's own keys stop here, so arrows move between levels.
                onKeyDown={(event) => event.key !== 'Escape' && event.key !== 'Tab' && event.stopPropagation()}
              >
                <span className="text-xs font-medium text-muted-foreground">{labels.effort}</span>
                <SegmentedControl
                  size="sm"
                  aria-label={labels.effort}
                  className="ms-auto"
                  value={chosen.value}
                  onValueChange={(next) => setEffort(String(next))}
                >
                  {levels.map((level) => (
                    <SegmentedControlItem key={level.value} value={level.value} className="px-2 text-xs">
                      {level.label}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </div>
            ) : null}
            {children ? <div className="px-3 py-2 text-xs text-muted-foreground">{children}</div> : null}
          </div>
        ) : null}
      </ComboboxContent>
    </Combobox>
  );
}

export { ModelPicker };
