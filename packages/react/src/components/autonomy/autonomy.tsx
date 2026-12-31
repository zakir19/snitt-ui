'use client';

import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { BanIcon, CheckIcon, EllipsisIcon, GripHorizontalIcon, HandIcon, LockIcon, type LucideIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { rubberBand, VelocityTracker } from '../../lib/gesture.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { complete, crossCut, levelOf, LEVELS, moveTo, type AutonomyLevel, type AutonomyValue } from './levels.ts';

const defaultLabels = defineLabels({
  alone: 'Does alone',
  ask: 'Asks first',
  never: 'Never does',
  empty: 'Nothing',
  cut: 'Cut between “{above}” and “{below}”',
  above: { one: '{count} action above', other: '{count} actions above' },
  move: 'Change “{name}”',
  moved: '{name}: {level}',
  fixed: 'Fixed',
});

export type AutonomyLabels = typeof defaultLabels;

export interface AutonomyAction {
  /** Tells the actions apart. It is what the value holds. */
  id: string;
  /** What it does, starting with a verb: “Send emails”. */
  title: string;
  /** A limit or a detail, such as “Up to 500 kr”. */
  description?: ReactNode;
  /** It stays at the level it has, and no cut moves past it. */
  fixed?: boolean;
}

const LOOKS: Record<AutonomyLevel, { icon: LucideIcon; row: string; mark: string }> = {
  alone: { icon: CheckIcon, row: 'bg-block text-secondary-foreground', mark: 'bg-primary text-primary-foreground' },
  ask: { icon: HandIcon, row: 'bg-block text-secondary-foreground', mark: 'bg-block text-secondary-foreground' },
  never: { icon: BanIcon, row: 'bg-muted text-muted-foreground', mark: 'bg-muted text-muted-foreground' },
};

interface Place {
  top: number;
  level?: string;
  /** The colour of the part in front. */
  color: string;
}

/** Where it lies in the page, whatever is moving. A list that gives way is a parent of its own, so they add up. */
function topWithin(element: HTMLElement, box: HTMLElement): number {
  let top = 0;
  let node: HTMLElement | null = element;
  while (node && node !== box) {
    top += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return top;
}

export interface AutonomyProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Everything the agent could do. */
  actions: readonly AutonomyAction[];
  /** The actions at each level when you keep them. */
  value?: AutonomyValue;
  /** The levels at first. Without it, every action asks first. */
  defaultValue?: AutonomyValue;
  /** Called whenever an action crosses a cut, also while the cut is being dragged. */
  onValueChange?: (value: AutonomyValue) => void;
  /** Called when the cut is let go or an action was moved. Save here. */
  onValueCommit?: (value: AutonomyValue) => void;
  /**
   * Turns off every change.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<AutonomyLabels>;
}

const NOTHING: AutonomyValue = { alone: [], ask: [], never: [] };

/**
 * One list of what an agent can do, with a cut through it. Above the cut it
 * acts alone, below it asks. Move the cut and the actions change sides.
 */
function Autonomy({
  actions,
  value: controlled,
  defaultValue = NOTHING,
  onValueChange,
  onValueCommit,
  disabled = false,
  labels: own,
  className,
  ref,
  ...props
}: AutonomyProps) {
  const labels = useLabels('autonomy', defaultLabels, own);
  const locale = useLocale();
  const id = useId();
  const [kept, setValue] = useControllableState<AutonomyValue>({ value: controlled, defaultValue, onChange: onValueChange });
  const byId = new Map(actions.map((action) => [action.id, action]));
  const value = complete(kept, [...byId.keys()]);
  const latest = useRef(value);
  const levels = LEVELS.filter((level) => value[level]);
  const [held, setHeld] = useState<number | null>(null);
  const [menu] = useState(() => MenuPrimitive.createHandle<string>());

  const root = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(root, ref), [ref]);
  const places = useRef(new Map<string, Place>());
  const grab = useRef<{ cut: number; offset: number; speed: VelocityTracker } | null>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // Rows change lists and headings change place, so everything glides from where it was.
  useLayoutEffect(() => {
    latest.current = value;
    const box = root.current;
    if (!box) return;
    const before = places.current;
    const now = new Map<string, Place>();
    for (const element of box.querySelectorAll<HTMLElement>('[data-flip]')) {
      const key = element.dataset.flip ?? '';
      const { level } = element.dataset;
      const old = before.get(key);
      const mark = element.querySelector('[data-mark]');
      const place = { top: topWithin(element, box), level, color: mark ? getComputedStyle(mark).backgroundColor : '' };
      now.set(key, place);
      // The cut in someone's hand is where the finger is.
      if (!old || key === `cut ${grab.current?.cut}`) continue;
      if (old.top !== place.top) glideFrom(element, { y: old.top - place.top });
      if (old.level === level) continue;
      // It passes over its neighbours, not behind them.
      motion(element, { zIndex: ['1', '1'] }, { duration: 340 });
      if (!mark) continue;
      motion(mark, { backgroundColor: [old.color, place.color] }, { duration: 180 });
      if (mark.firstElementChild) motion(mark.firstElementChild, { scale: ['0.4', '1'] }, { spring: 'loose' });
    }
    places.current = now;
  });

  const isFixed = (action: string): boolean => Boolean(byId.get(action)?.fixed);

  /** Moves the cut past one action. Says whether it did. */
  const cross = (cut: number, down: boolean): string | undefined => {
    const above = levels[cut]!;
    const next = crossCut(latest.current, above, down, isFixed);
    if (next === latest.current) return undefined;
    const moved = down ? next[above]!.at(-1)! : latest.current[above]!.at(-1)!;
    const before = latest.current;
    flushSync(() => setValue(next));
    // A controlling parent may have said no.
    return levelOf(latest.current, moved) === levelOf(before, moved) ? undefined : moved;
  };

  const say = (moved: string): void =>
    announce(fillLabel(locale, labels.moved, { name: byId.get(moved)?.title ?? '', level: String(labels[levelOf(latest.current, moved)]) }));

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, cut: number): void => {
    const down = event.key === 'ArrowDown' || event.key === 'End';
    if (disabled || (!down && event.key !== 'ArrowUp' && event.key !== 'Home')) return;
    event.preventDefault();
    const once = event.key.startsWith('Arrow');
    let last: string | undefined;
    for (let count = 0; count < (once ? 1 : actions.length); count += 1) {
      const moved = cross(cut, down);
      if (!moved) break;
      last = moved;
    }
    if (!last) return;
    say(last);
    onValueCommit?.(latest.current);
  };

  /** How far the finger is from where the cut lies in the page. */
  const pull = (event: PointerEvent, cut: HTMLElement): number =>
    event.clientY - root.current!.getBoundingClientRect().top - grab.current!.offset - cut.offsetTop;

  const onPointerMove = (event: PointerEvent<HTMLElement>, cut: number): void => {
    const state = grab.current;
    if (!state) return;
    const bar = event.currentTarget;
    state.speed.add(event.clientY);
    // A fast finger passes several rows between two frames.
    for (let count = 0; count < actions.length; count += 1) {
      const distance = pull(event, bar);
      const down = distance > 0;
      const list = (down ? bar.nextElementSibling : bar.previousElementSibling) as HTMLElement | null;
      const row = (down ? list?.firstElementChild : list?.lastElementChild) as HTMLElement | null;
      if (!row?.dataset.level || Math.abs(distance) < row.offsetHeight / 2 || !cross(cut, down)) break;
    }
    const distance = pull(event, bar);
    const next = (distance > 0 ? value[levels[cut + 1]!]?.[0] : value[levels[cut]!]?.at(-1)) ?? '';
    // With nothing left to pass it gives way less and less.
    const room = !byId.has(next) || isFixed(next) ? 0 : 200;
    bar.style.translate = `0 ${rubberBand(distance, -room, room, 60)}px`;
  };

  const letGo = (event: PointerEvent<HTMLElement>): void => {
    const state = grab.current;
    if (!state) return;
    grab.current = null;
    const bar = event.currentTarget;
    const distance = Number.parseFloat(bar.style.translate.split(' ')[1] ?? '0') || 0;
    bar.style.translate = '';
    glideFrom(bar, { y: distance }, { spring: 'loose', velocity: [0, state.speed.read()] });
    setHeld(null);
    onValueCommit?.(latest.current);
  };

  const heading = (level: AutonomyLevel): ReactNode => (
    <>
      {labels[level] as string}
      <NumberTicker value={value[level]?.length ?? 0} className="ms-2 font-normal" />
    </>
  );

  return (
    <div
      ref={both}
      role="group"
      data-slot="autonomy"
      data-disabled={disabled || undefined}
      className={cn('relative isolate flex w-full min-w-0 flex-col text-sm', className)}
      {...props}
    >
      <p aria-hidden="true" data-slot="autonomy-heading" className="flex h-8 items-center px-1 font-medium">
        {heading(levels[0]!)}
      </p>
      {levels.flatMap((level, index) => {
        const { icon: Icon, row, mark } = LOOKS[level];
        const list = value[level] ?? [];
        // Holding a cut opens it: what is above gives way upwards, what is below downwards.
        const give = held === null ? undefined : index <= held ? 'motion-safe:-translate-y-0.75' : 'motion-safe:translate-y-0.75';
        return [
          index > 0 ? (
            <div
              key={`cut ${level}`}
              role="separator"
              tabIndex={disabled ? undefined : 0}
              aria-orientation="horizontal"
              aria-label={fillLabel(locale, labels.cut, { above: String(labels[levels[index - 1]!]), below: String(labels[level]) })}
              aria-valuemin={0}
              aria-valuemax={actions.length}
              aria-valuenow={levels.slice(0, index).reduce((sum, upper) => sum + (value[upper]?.length ?? 0), 0)}
              aria-valuetext={fillLabel(locale, labels.above, {
                count: levels.slice(0, index).reduce((sum, upper) => sum + (value[upper]?.length ?? 0), 0),
              })}
              aria-disabled={disabled || undefined}
              data-slot="autonomy-cut"
              data-flip={`cut ${index - 1}`}
              data-held={held === index - 1 ? '' : undefined}
              onKeyDown={(event) => onKeyDown(event, index - 1)}
              onPointerDown={(event) => {
                if (disabled || event.button !== 0) return;
                const bar = event.currentTarget;
                // Caught on its way back it stays where it is.
                const shift = bar.getBoundingClientRect().top - root.current!.getBoundingClientRect().top - bar.offsetTop;
                for (const animation of bar.getAnimations()) animation.cancel();
                grab.current = {
                  cut: index - 1,
                  offset: event.clientY - root.current!.getBoundingClientRect().top - bar.offsetTop - shift,
                  speed: new VelocityTracker(),
                };
                bar.style.translate = `0 ${shift}px`;
                bar.setPointerCapture(event.pointerId);
                setHeld(index - 1);
              }}
              onPointerMove={(event) => onPointerMove(event, index - 1)}
              onLostPointerCapture={letGo}
              className={cn(
                'group/cut relative z-2 flex h-11 w-full touch-none items-center outline-none select-none', // lint-ok: outline - the ring is on the handle inside it
                disabled ? 'cursor-not-allowed' : 'cursor-row-resize data-held:cursor-grabbing',
              )}
            >
              <span
                className={cn(
                  'flex h-8 items-center gap-2 rounded-loose border border-transparent bg-foreground ps-2.5 pe-3.5 font-medium text-background',
                  '[transition:scale_var(--spring-pop),box-shadow_150ms_ease] group-data-held/cut:scale-105 group-data-held/cut:shadow-lg motion-reduce:scale-100!',
                  'group-focus-visible/cut:outline-2 group-focus-visible/cut:outline-offset-2 group-focus-visible/cut:outline-ring',
                )}
              >
                <GripHorizontalIcon aria-hidden="true" className="size-4 shrink-0" />
                <span className="flex min-w-0 items-center whitespace-nowrap">{heading(level)}</span>
              </span>
            </div>
          ) : null,
          <ul
            key={level}
            aria-label={String(labels[level])}
            data-slot="autonomy-list"
            className={cn('sn-cut-y min-w-0 [transition:translate_var(--spring-press)] motion-reduce:transition-none', give)}
          >
            {list.length ? (
              list.map((actionId) => {
                const action = byId.get(actionId)!;
                return (
                  <li
                    key={actionId}
                    data-slot="autonomy-action"
                    data-flip={actionId}
                    data-level={level}
                    // Two parts, cut like the rest. The one in front carries the level.
                    className="relative flex min-w-0 gap-(--cut,2px) overflow-clip rounded-lg"
                  >
                    <span data-mark="" className={cn('grid w-10 shrink-0 place-items-center rounded-e-cut border border-transparent', mark)}>
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className={cn('flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-s-cut border border-transparent py-1.5 ps-3 pe-1.5', row)}>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium wrap-anywhere">{action.title}</span>
                        {action.description ? <span className="block text-muted-foreground wrap-anywhere">{action.description}</span> : null}
                    </span>
                    {action.fixed ? (
                      <span className="grid size-8 shrink-0 place-items-center">
                        <LockIcon role="img" aria-label={String(labels.fixed)} className="size-4" />
                      </span>
                    ) : (
                      <DropdownMenuTrigger
                        handle={menu}
                        payload={actionId}
                        id={`${id}${actionId}`}
                        render={
                          <Button variant="ghost" size="icon-sm" disabled={disabled} aria-label={fillLabel(locale, labels.move, { name: action.title })} className="text-current">
                            <EllipsisIcon aria-hidden="true" />
                          </Button>
                        }
                      />
                    )}
                    </span>
                  </li>
                );
              })
            ) : (
              <li data-slot="autonomy-empty" className="flex min-h-11 items-center px-3 text-muted-foreground">
                {String(labels.empty)}
              </li>
            )}
          </ul>,
        ];
      })}
      {/* One menu for all rows: a row that changes lists would take its own along. */}
      <DropdownMenu handle={menu}>
        {({ payload }) => (
          <DropdownMenuContent align="end" className="min-w-40" finalFocus={() => document.getElementById(`${id}${payload}`)}>
            <DropdownMenuRadioGroup
              value={payload === undefined ? undefined : levelOf(value, payload)}
              onValueChange={(level: AutonomyLevel) => {
                if (payload === undefined) return;
                const next = moveTo(latest.current, payload, level);
                if (next === latest.current) return;
                flushSync(() => setValue(next));
                say(payload);
                onValueCommit?.(latest.current);
              }}
            >
              {levels.map((level) => (
                <DropdownMenuRadioItem key={level} value={level} closeOnClick>
                  {String(labels[level])}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        )}
      </DropdownMenu>
    </div>
  );
}

export { Autonomy, levelOf };
export type { AutonomyLevel, AutonomyValue } from './levels.ts';
