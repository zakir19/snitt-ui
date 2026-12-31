'use client';

import { RefreshCwIcon, TriangleAlertIcon } from 'lucide-react';
import { createContext, use, useEffect, useRef, useState, type ComponentProps } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select/select.tsx';

const defaultLabels = {
  granted: 'Taken for granted',
  stale: 'The marked parts are out of date.',
  outdated: '(out of date)',
  update: 'Write them again',
  updating: 'Writing',
  undo: 'Undo',
  updated: 'The answer is up to date.',
  failed: 'That did not work. Try again.',
};

export type AssumptionsLabels = typeof defaultLabels;

export interface Assumption {
  id: string;
  /** What it is about, for screen readers: “VAT”. */
  label: string;
  /** What it could be. Each label has to say enough on its own: “VAT included”. */
  options: readonly { value: string; label: string }[];
}

/** What was assumed, by the id of the assumption. */
export type AssumptionValues = Readonly<Record<string, string>>;

interface AssumptionsState {
  items: readonly Assumption[];
  value: AssumptionValues;
  set: (id: string, value: string) => void;
  /** The ones that are no longer what the answer was written with. */
  changed: readonly string[];
  /** The one someone is pointing at. */
  aim: string | null;
  setAim: (id: string | null) => void;
  update: () => void;
  undo: () => void;
  pending: boolean;
  failed: boolean;
  labels: AssumptionsLabels;
}

const AssumptionsContext = createContext<AssumptionsState | null>(null);

function useAssumptions(part: string): AssumptionsState {
  const state = use(AssumptionsContext);
  if (!state) throw new Error(`${part} goes inside Assumptions.`);
  return state;
}

export interface AssumptionsProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Everything the answer takes for granted. */
  items: readonly Assumption[];
  /** What is assumed now, when you keep it. */
  value?: AssumptionValues;
  /** What was assumed at first. The answer was written with this. */
  defaultValue?: AssumptionValues;
  /** Called when someone changes an assumption. */
  onValueChange?: (value: AssumptionValues) => void;
  /** What the shown answer was written with, when you keep it. */
  answered?: AssumptionValues;
  /**
   * Writes the parts that are out of date again. It gets the assumptions and
   * the ids of the changed ones. Return a promise and the answer waits for it.
   */
  onUpdate?: (value: AssumptionValues, changed: string[]) => void | Promise<unknown>;
  /** Replaces the built-in texts. */
  labels?: Partial<AssumptionsLabels>;
}

const NONE: AssumptionValues = {};

/** Holds what an answer takes for granted, and knows which parts of it that touches. */
function Assumptions({
  items,
  value: controlled,
  defaultValue = NONE,
  onValueChange,
  answered: keptAnswered,
  onUpdate,
  labels: own,
  className,
  children,
  ...props
}: AssumptionsProps) {
  const labels = useLabels('assumptions', defaultLabels, own);
  const [value, setValue] = useControllableState<AssumptionValues>({ value: controlled, defaultValue, onChange: onValueChange });
  const [ownAnswered, setAnswered] = useState(value);
  const answered = keptAnswered ?? ownAnswered;
  const [aim, setAim] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const changed = items.filter((item) => value[item.id] !== answered[item.id]).map((item) => item.id);
  const isStale = changed.length > 0;

  useEffect(() => {
    prepareAnnouncer();
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Said once, when the answer stops being right, and not again for every change after it.
  const wasStale = useRef(isStale);
  useEffect(() => {
    if (isStale !== wasStale.current) announce(isStale ? labels.stale : labels.updated);
    wasStale.current = isStale;
  }, [isStale, labels.stale, labels.updated]);

  const update = (): void => {
    if (pending) return;
    // What is asked for now. Someone may change their mind while it is written.
    const asked = value;
    const fail = (): void => {
      setFailed(true);
      announce(labels.failed, 'assertive');
    };
    setFailed(false);
    try {
      const result = onUpdate?.(asked, changed);
      if (!(result instanceof Promise)) return setAnswered(asked);
      setPending(true);
      result
        .then(
          () => alive.current && setAnswered(asked),
          () => alive.current && fail(),
        )
        .finally(() => alive.current && setPending(false));
    } catch {
      fail();
    }
  };

  const state: AssumptionsState = {
    items,
    value,
    set: (id, next) => {
      setFailed(false);
      setValue((current) => ({ ...current, [id]: next }));
    },
    changed,
    aim,
    setAim,
    update,
    undo: () => {
      setFailed(false);
      setValue(answered);
    },
    pending,
    failed,
    labels,
  };

  return (
    <AssumptionsContext value={state}>
      <div data-slot="assumptions" data-stale={isStale || undefined} className={cn('grid w-full min-w-0 gap-3 text-sm', className)} {...props}>
        {children}
      </div>
    </AssumptionsContext>
  );
}

export interface AssumptionsListProps extends ComponentProps<'ul'> {}

/** The assumptions as a row of choices. Point at one, and the parts of the answer that hang on it are marked. */
function AssumptionsList({ className, ...props }: AssumptionsListProps) {
  const { items, value, set, changed, setAim, labels } = useAssumptions('AssumptionsList');
  return (
    <ul aria-label={labels.granted} data-slot="assumptions-list" className={cn('flex min-w-0 flex-wrap gap-1.5', className)} {...props}>
      {items.map((item) => (
        <li key={item.id} className="min-w-0" onPointerEnter={() => setAim(item.id)} onPointerLeave={() => setAim(null)} onFocus={() => setAim(item.id)} onBlur={() => setAim(null)}>
          <Select items={[...item.options]} value={value[item.id] ?? null} onValueChange={(next) => next !== null && set(item.id, String(next))}>
            <SelectTrigger
              size="sm"
              aria-label={item.label}
              data-changed={changed.includes(item.id) || undefined}
              className="w-auto max-w-full data-changed:rounded-loose data-changed:border-warning-edge [transition:border-radius_var(--spring-loose),background-color_120ms_ease,border-color_120ms_ease] motion-reduce:transition-none"
            >
              <SelectValue placeholder={item.label} />
            </SelectTrigger>
            <SelectContent>
              {item.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </li>
      ))}
    </ul>
  );
}

export interface AssumptionTextProps extends ComponentProps<'span'> {
  /** The ids of the assumptions this part was worked out from. */
  uses: string | readonly string[];
}

/** A part of the answer that hangs on one or more assumptions. */
function AssumptionText({ uses, className, children, ...props }: AssumptionTextProps) {
  const { changed, aim, pending, labels } = useAssumptions('AssumptionText');
  const needs = typeof uses === 'string' ? [uses] : uses;
  const isStale = needs.some((id) => changed.includes(id));
  const isLinked = aim !== null && needs.includes(aim);
  return (
    <span
      data-slot="assumption-text"
      data-linked={isLinked || undefined}
      data-stale={isStale || undefined}
      aria-busy={(isStale && pending) || undefined}
      className={cn(
        'snitt-marker rounded-sm underline decoration-transparent decoration-dotted underline-offset-4 transition-[background-size,text-decoration-color]',
        'data-linked:[--snitt-mark:var(--color-secondary-hover)] data-linked:decoration-primary-edge',
        'data-stale:[--snitt-mark:var(--color-warning)] data-stale:text-warning-foreground data-stale:decoration-warning-edge',
        className,
      )}
      {...props}
    >
      {children}
      {isStale ? <span className="sr-only"> {labels.outdated}</span> : null}
    </span>
  );
}

export interface AssumptionsUpdateProps extends ComponentProps<'div'> {}

/** Shows up when the answer is out of date, with the way to write it again and the way back. */
function AssumptionsUpdate({ className, ...props }: AssumptionsUpdateProps) {
  const { changed, update, undo, pending, failed, labels } = useAssumptions('AssumptionsUpdate');
  const box = useRef<HTMLDivElement>(null);
  const isStale = changed.length > 0;
  const hadFocus = useRef(false);

  // The buttons leave when their work is done. Focus goes to the box they were in, not to the top of the page.
  useEffect(() => {
    if (!isStale && hadFocus.current) box.current?.focus({ preventScroll: true });
    hadFocus.current = false;
  }, [isStale]);
  const keep = (act: () => void): (() => void) => () => {
    hadFocus.current = true;
    act();
  };

  return (
    <AutoHeight ref={box} tabIndex={-1} data-slot="assumptions-update" className={cn('sn-focus rounded-lg', className)} {...props}>
      {isStale ? (
        // The tone is a solid part cut from the message, as in Alert.
        <div className="flex gap-(--cut,2px)">
          <span aria-hidden="true" className="grid w-10 shrink-0 place-items-center rounded-s-lg rounded-e-cut border border-transparent bg-warning text-warning-foreground">
            <TriangleAlertIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 rounded-s-cut rounded-e-lg border border-transparent bg-block p-1.5 ps-3 text-secondary-foreground">
            <p className="min-w-40 flex-1">{failed ? labels.failed : labels.stale}</p>
            <div className="ms-auto flex gap-1.5">
              <Button variant="ghost" size="sm" className="text-current" disabled={pending} onClick={keep(undo)}>
                {labels.undo}
              </Button>
              <Button size="sm" loading={pending} loadingText={labels.updating} onClick={keep(update)}>
                <RefreshCwIcon aria-hidden="true" />
                {labels.update}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </AutoHeight>
  );
}

export { Assumptions, AssumptionsList, AssumptionsUpdate, AssumptionText };
