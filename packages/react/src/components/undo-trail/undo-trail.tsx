'use client';

import { CheckIcon, LockIcon, Undo2Icon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { listFormat, numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { RelativeTime } from '../relative-time/relative-time.tsx';
import { Swap } from '../swap/swap.tsx';
import { isOpen, redoSet, undoSet, type UndoEntry } from './trail.ts';

const defaultLabels = defineLabels({
  undo: { one: 'Take back', other: 'Take back {count}' },
  redo: { one: 'Put back', other: 'Put back {count}' },
  undone: 'Taken back',
  left: '{time} left',
  final: 'Final',
  tooLate: 'Too late to take back',
  needed: '“{name}” was built on it and cannot be taken back',
  failed: 'That did not work. Try again.',
  saidUndone: 'Taken back: {names}',
  saidRedone: 'Put back: {names}',
});

export type UndoTrailLabels = typeof defaultLabels;

const subscribe = (listener: () => void): (() => void) => {
  const timer = setInterval(listener, 1000);
  document.addEventListener('visibilitychange', listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', listener);
  };
};
const still = (): (() => void) => () => {};

/** The time in whole seconds. It only ticks while something is running out. */
function useNow(ticking: (now: number) => boolean): number {
  const [active, setActive] = useState(true);
  const now = useSyncExternalStore(active ? subscribe : still, () => Math.floor(Date.now() / 1000) * 1000, () => 0);
  const runs = ticking(now);
  if (active !== runs && now) setActive(runs);
  return now;
}

export interface UndoTrailProps extends Omit<ComponentProps<'ol'>, 'children'> {
  /** What was done, newest first. */
  entries: readonly UndoEntry[];
  /** The ids of what was taken back, when you keep them. */
  undone?: readonly string[];
  /** What was taken back at first, for a saved conversation. */
  defaultUndone?: readonly string[];
  /** Called with every id that is taken back now. */
  onUndoneChange?: (undone: readonly string[]) => void;
  /**
   * Takes them back for real, in this order: what was built last goes first.
   * Return a promise and the rows wait for it. When it fails, they say so.
   */
  onUndo?: (ids: string[]) => void | Promise<unknown>;
  /** Does them again, in this order. Without it, nothing can be put back. */
  onRedo?: (ids: string[]) => void | Promise<unknown>;
  /** Replaces the built-in texts. */
  labels?: Partial<UndoTrailLabels>;
}

/** What an agent did, each step with its own way back. What was built on a step goes with it. */
function UndoTrail({
  entries,
  undone: controlled,
  defaultUndone = [],
  onUndoneChange,
  onUndo,
  onRedo,
  labels: own,
  className,
  ref,
  ...props
}: UndoTrailProps) {
  const labels = useLabels('undo-trail', defaultLabels, own);
  const locale = useLocale();
  const hydrated = useHydrated();
  // A new step lands on top and the others make room.
  const list = useListMotion<HTMLOListElement>();
  const both = useMemo(() => mergeRefs(list, ref), [list, ref]);
  const [undone, setUndone] = useControllableState<readonly string[]>({ value: controlled, defaultValue: defaultUndone, onChange: onUndoneChange });
  /** The step someone is about to take back. */
  const [aim, setAim] = useState<string | null>(null);
  const [busy, setBusy] = useState<readonly string[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const alive = useRef(true);
  const runsOut = ({ id, until }: UndoEntry, at: number): boolean => typeof until === 'string' && !undone.includes(id) && Date.parse(until) > at;
  const now = useNow((at) => entries.some((entry) => runsOut(entry, at)));
  const nameOf = (id: string): string => entries.find((entry) => entry.id === id)?.title ?? '';

  useEffect(() => {
    prepareAnnouncer();
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const finish = (ids: string[], back: boolean): void => {
    setUndone((current) => (back ? current.filter((id) => !ids.includes(id)) : [...current, ...ids]));
    setAim(null);
    announce(fillLabel(locale, back ? labels.saidRedone : labels.saidUndone, { names: listFormat(locale).format(ids.map(nameOf)) }));
  };

  const run = (id: string, ids: string[], back: boolean): void => {
    if (busy.length) return;
    setFailed(null);
    const fail = (): void => {
      setFailed(id);
      announce(String(labels.failed), 'assertive');
    };
    try {
      const result = (back ? onRedo : onUndo)?.(ids);
      if (!(result instanceof Promise)) return finish(ids, back);
      setBusy(ids);
      result
        .then(
          () => alive.current && finish(ids, back),
          () => alive.current && fail(),
        )
        .finally(() => alive.current && setBusy([]));
    } catch {
      fail();
    }
  };

  const timeLeft = (until: string): string => {
    const seconds = Math.max(0, Math.round((Date.parse(until) - now) / 1000));
    const [count, unit] = seconds < 90 ? [seconds, 'second'] : seconds < 5400 ? [Math.round(seconds / 60), 'minute'] : [Math.round(seconds / 3600), 'hour'];
    return fillLabel(locale, labels.left, { time: numberFormat(locale, { style: 'unit', unit: unit as string }).format(count as number) });
  };

  const going = aim ? undoSet(entries, aim, undone) : [];

  return (
    <ol ref={both} data-slot="undo-trail" className={cn('sn-cut-y relative w-full min-w-0 text-sm', className)} {...props}>
      {entries.map((entry) => {
        const { id, title, detail, time, until, reason } = entry;
        const isUndone = undone.includes(id);
        const ids = isUndone ? redoSet(entries, id, undone) : undoSet(entries, id, undone);
        // One step that is final holds everything it was built on.
        const stuck = isUndone || !hydrated ? undefined : ids.map((other) => entries.find((item) => item.id === other)!).find((item) => !isOpen(item, now));
        const why = !stuck
          ? undefined
          : stuck.id !== id
            ? fillLabel(locale, labels.needed, { name: stuck.title })
            : (reason ?? String(until === false ? labels.final : labels.tooLate));
        const waits = busy.includes(id);
        const goes = going.includes(id) || waits;
        const canAct = isUndone ? Boolean(onRedo) || !onUndo : !stuck;
        const state = isUndone ? 'undone' : stuck ? 'final' : goes ? 'going' : 'done';
        const action = fillLabel(locale, isUndone ? labels.redo : labels.undo, { count: ids.length });
        const Icon = state === 'final' ? LockIcon : state === 'done' ? CheckIcon : Undo2Icon;
        return (
          <li
            key={id}
            data-slot="undo-trail-entry"
            data-state={state}
            data-undone={isUndone || undefined}
            data-goes={goes || undefined}
            // What was built last goes first.
            style={{ transitionDelay: `${Math.min(5, Math.max(0, going.indexOf(id))) * 25}ms` }}
            className={cn(
              // Two parts, cut like the rest. The one in front says what will happen to it.
              'group/entry relative flex min-w-0 gap-(--cut,2px) overflow-clip rounded-lg',
              '[transition:translate_var(--spring-loose),border-radius_var(--spring-loose)] motion-reduce:transition-none',
              'data-goes:rounded-loose! sm:motion-safe:data-goes:ltr:translate-x-1.5 sm:motion-safe:data-goes:rtl:-translate-x-1.5',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'grid w-10 shrink-0 place-items-center rounded-e-cut border border-transparent transition-colors duration-150',
                goes ? 'bg-primary text-primary-foreground' : isUndone ? 'bg-muted text-muted-foreground' : 'bg-block text-secondary-foreground',
              )}
            >
              <Swap value={state} effect="pop">
                <Icon className="size-4 rtl:-scale-x-100" />
              </Swap>
            </span>
            <div
              className={cn(
                'flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-s-cut border border-transparent py-2 ps-3 pe-2 transition-colors duration-150',
                isUndone ? 'bg-muted text-muted-foreground' : 'bg-block text-secondary-foreground',
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium wrap-anywhere">
                  <span className="snitt-strike">{title}</span>
                </p>
                <p className="wrap-anywhere text-muted-foreground">
                  {isUndone ? `${String(labels.undone)}. ` : null}
                  {failed === id ? <span className="text-destructive-ink">{String(labels.failed)} </span> : null}
                  {why ? `${why}. `.replace('.. ', '. ') : detail}
                  {time ? (
                    <>
                      {!why && detail ? ' · ' : null}
                      <RelativeTime date={time} tooltip={false} />
                    </>
                  ) : null}
                  {!isUndone && !stuck && hydrated && typeof until === 'string' ? <span className="tabular-nums"> · {timeLeft(until)}</span> : null}
                </p>
              </div>
              {canAct ? (
                <Button
                  variant="ghost"
                  size="sm"
                  loading={waits && (aim === id || ids.at(-1) === id)}
                  aria-disabled={busy.length > 0 || undefined}
                  aria-label={`${action}: ${listFormat(locale).format(ids.map(nameOf))}`}
                  // The row moves away from under the pointer, so the button reaches back to where it was.
                  className="text-current in-data-goes:before:absolute in-data-goes:before:inset-y-0 in-data-goes:before:-inset-s-2 in-data-goes:before:w-2"
                  onPointerEnter={() => !isUndone && !busy.length && setAim(id)}
                  onPointerLeave={() => !busy.length && setAim(null)}
                  onFocus={() => !isUndone && !busy.length && setAim(id)}
                  onBlur={() => !busy.length && setAim(null)}
                  onClick={() => run(id, ids, isUndone)}
                >
                  <Swap value={action}>{action}</Swap>
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export { redoSet, undoSet, UndoTrail };
export type { UndoEntry } from './trail.ts';
