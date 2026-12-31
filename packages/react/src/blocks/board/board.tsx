'use client';

import { useCallback, useRef, useState } from 'react';
import { CalendarIcon, CheckIcon, CircleAlertIcon, ListChecksIcon, PanelTopOpenIcon, PlusIcon } from 'lucide-react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { Dialog, DialogContent, DialogTrigger, createDialogHandle } from '@snitt-ui/react/dialog';
import { DropdownMenuItem } from '@snitt-ui/react/dropdown-menu';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import {
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  KanbanMenu,
  type KanbanOrder,
} from '@snitt-ui/react/kanban';
import { announce } from '@snitt-ui/react/lib/announce';
import { addDays, daysBetween, formatDay } from '@snitt-ui/react/lib/dates';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { SearchField } from '@snitt-ui/react/search-field';
import { Swap } from '@snitt-ui/react/swap';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';
import { TODAY, repairs, staff, stages, start, type Repair } from './data.ts';
import { NewRepair, Person, RepairDetails } from './dialogs.tsx';

type Due = 'all' | 'week' | 'late';

const dueWithin = (repair: Repair, due: Due, ready: boolean): boolean => {
  const days = daysBetween(TODAY, repair.due);
  if (due === 'late') return days < 0 && !ready;
  if (due === 'week') return days <= daysBetween(TODAY, addDays(TODAY, 6)) && !ready;
  return true;
};

/** When it is due, in words. Late is said as well as coloured. */
function DueDay({ day, ready }: { day: string; ready: boolean }) {
  const locale = useLocale();
  const days = daysBetween(TODAY, day);
  const date = formatDay(day, locale, { day: 'numeric', month: 'short' });
  if (!ready && days < 0) {
    return (
      <span className="flex items-center gap-1 font-medium text-destructive-ink">
        <CircleAlertIcon aria-hidden="true" className="size-3.5" />
        Late, {date}
      </span>
    );
  }
  const soon = !ready && days <= 1;
  return (
    <span className={soon ? 'flex items-center gap-1 font-medium text-warning-ink' : 'flex items-center gap-1 text-muted-foreground'}>
      <CalendarIcon aria-hidden="true" className="size-3.5" />
      <span className="sr-only">Due </span>
      {soon ? (days === 0 ? 'Today' : 'Tomorrow') : date}
    </span>
  );
}

export default function Board() {
  const [jobs, setJobs] = useState(() => new Map(repairs.map((repair) => [repair.id, repair])));
  const [order, setOrder] = useState<KanbanOrder>(start);
  const [query, setQuery] = useState('');
  const [who, setWho] = useState<string[]>([]);
  const [due, setDue] = useState<Due>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // Filtering and adding move the cards from here. A drag or a menu move brings its own movement.
  const [settle, setSettle] = useState(true);
  const [details] = useState(() => createDialogHandle());
  const last = useRef(start.received!.length + 216);

  const cardMotion = useListMotion<HTMLUListElement>({ enabled: settle });
  const lists = useCallback(
    (board: HTMLDivElement | null) => {
      const cleanups = [...(board?.querySelectorAll<HTMLUListElement>('[data-slot="kanban-cards"]') ?? [])].map(cardMotion);
      return () => cleanups.forEach((cleanup) => typeof cleanup === 'function' && cleanup());
    },
    [cardMotion],
  );

  const stageOf = (id: string, from: KanbanOrder = order): string =>
    Object.keys(from).find((column) => from[column]!.includes(id)) ?? 'received';

  const matches = (id: string, find: string, people: string[], when: Due): boolean => {
    const repair = jobs.get(id)!;
    const text = `${repair.title} ${repair.item} ${repair.customer}`.toLowerCase();
    return (
      text.includes(find.trim().toLowerCase()) &&
      (!people.length || people.includes(repair.who)) &&
      dueWithin(repair, when, stageOf(id) === 'ready')
    );
  };

  const filter = (next: { query?: string; who?: string[]; due?: Due }): void => {
    const find = next.query ?? query;
    const people = next.who ?? who;
    const when = next.due ?? due;
    setSettle(true);
    setQuery(find);
    setWho(people);
    setDue(when);
    const count = [...jobs.keys()].filter((id) => matches(id, find, people, when)).length;
    announce(`${count} ${count === 1 ? 'repair' : 'repairs'} shown`);
  };

  const filtering = Boolean(query || who.length || due !== 'all');
  const visible: KanbanOrder = Object.fromEntries(
    stages.map(({ value }) => [value, order[value]!.filter((id) => matches(id, query, who, due))]),
  );
  const count = Object.values(visible).flat().length;
  const openCount = jobs.size - order.ready!.length;
  const late = [...jobs.values()].filter((repair) => dueWithin(repair, 'late', stageOf(repair.id) === 'ready')).length;

  /** The board only knows the cards on show. The hidden ones keep their places. */
  const reorder = (next: KanbanOrder): void => {
    const onShow = new Set(Object.values(next).flat());
    setSettle(false);
    setOrder((all) =>
      Object.fromEntries(
        Object.entries(all).map(([column, ids]) => {
          const merged = [...(next[column] ?? [])];
          ids.forEach((id, index) => !onShow.has(id) && merged.splice(index, 0, id));
          return [column, merged];
        }),
      ),
    );
  };

  const save = (repair: Repair, stage: string): void => {
    const before = stageOf(repair.id);
    setSettle(true);
    setJobs((all) => new Map(all).set(repair.id, repair));
    if (stage !== before) {
      setOrder((all) => ({ ...all, [before]: all[before]!.filter((id) => id !== repair.id), [stage]: [...all[stage]!, repair.id] }));
    }
    setOpen(null);
    toast.success(stage === before ? 'Repair saved' : `Moved to ${stages.find((item) => item.value === stage)!.label}`, {
      description: `${repair.title} for ${repair.customer}.`,
    });
  };

  const add = (fields: Omit<Repair, 'id'>): void => {
    const id = `r-${(last.current += 1)}`;
    setSettle(true);
    setJobs((all) => new Map(all).set(id, { id, ...fields }));
    setOrder((all) => ({ ...all, received: [id, ...all.received!] }));
    // Whatever was filtered out, the new card has to be seen.
    setQuery('');
    setWho([]);
    setDue('all');
    setAdding(false);
    toast.success('Repair added', { description: `${fields.title} for ${fields.customer}.` });
  };

  const card = (id: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-sortable-item="${id}"]:not([data-ghost])`);
  const current = shown ? jobs.get(shown) : undefined;

  return (
    <main className="min-h-dvh bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Repairs</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Nordlund & Co workshop. <NumberTicker value={openCount} /> open, <NumberTicker value={late} /> late.
            </p>
          </div>
          <Button onClick={() => setAdding(true)}>
            <ButtonIcon>
              <PlusIcon aria-hidden="true" />
            </ButtonIcon>
            New repair
          </Button>
        </header>

        <div role="search" aria-label="Filter repairs" className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SearchField
            aria-label="Search repairs"
            placeholder="Search item or customer"
            value={query}
            onValueChange={(next) => filter({ query: next })}
            className="w-full sm:w-64"
          />
          <ToggleGroup multiple aria-label="Assigned to" value={who} onValueChange={(next) => filter({ who: next })}>
            {staff.map((name) => (
              <ToggleGroupItem key={name} value={name} className="gap-1.5 ps-1.5 pe-2.5">
                {/* A tick takes the face's place, so a chosen person does not depend on colour. */}
                <Swap value={who.includes(name)} effect="pop">
                  {who.includes(name) ? (
                    <span className="grid size-6 place-items-center rounded-full border border-transparent bg-primary text-primary-foreground">
                      <CheckIcon aria-hidden="true" className="size-3.5" />
                    </span>
                  ) : (
                    <Avatar name={name} size="xs" aria-hidden="true" />
                  )}
                </Swap>
                <span className="max-sm:sr-only">
                  {name.split(' ')[0]}
                  <span className="sr-only"> {name.split(' ')[1]}</span>
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <SegmentedControl aria-label="Due" value={due} onValueChange={(next) => filter({ due: next as Due })}>
            {/* An element of its own, so the words are never cut short under the sliding ink. */}
            <SegmentedControlItem value="all">
              <span>Any date</span>
            </SegmentedControlItem>
            <SegmentedControlItem value="week">
              <span>This week</span>
            </SegmentedControlItem>
            <SegmentedControlItem value="late">
              <span>Late</span>
            </SegmentedControlItem>
          </SegmentedControl>
          {filtering ? (
            <Button variant="ghost" onClick={() => filter({ query: '', who: [], due: 'all' })}>
              Clear filters
            </Button>
          ) : null}
        </div>

        <section aria-labelledby="board-title" ref={lists}>
          <h2 id="board-title" className="sr-only">
            Board
          </h2>
          {/* Kept on the page while it is empty, so its cards can come back the way they left. */}
          <Kanban aria-label="Repairs by stage" onReorder={reorder} labels={{ empty: filtering ? 'No match' : 'Nothing here' }} className="-mx-1 w-auto items-stretch gap-3 lg:min-h-120">
            {stages.map((stage) => (
              <KanbanColumn key={stage.value} value={stage.value} label={stage.label} className="lg:w-auto lg:min-w-0 lg:flex-1">
                <KanbanColumnHeader />
                <KanbanCards className="max-h-none flex-1">
                  {visible[stage.value]!.map((id) => {
                    const repair = jobs.get(id)!;
                    const done = repair.steps.filter((step) => step.done).length;
                    return (
                      <KanbanCard
                        key={id}
                        value={id}
                        label={`${repair.title}, ${repair.item}`}
                        className="hover:bg-[color-mix(in_oklab,var(--color-card),var(--color-accent)_50%)]"
                        onClick={(event) => {
                          const target = event.target as Element;
                          // Clicks in the menu arrive here too, though it is drawn elsewhere.
                          if (!event.currentTarget.contains(target) || target.closest('button')) return;
                          event.currentTarget.querySelector<HTMLButtonElement>('[data-open]')?.click();
                        }}
                      >
                        {/* Not for pressing: it is as large as the card, so the details grow out of the card. */}
                        <DialogTrigger
                          handle={details}
                          data-open=""
                          data-repair={id}
                          tabIndex={-1}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 -z-10"
                        />
                        <p className="leading-5 font-medium text-pretty">{repair.title}</p>
                        <p className="mt-0.5 leading-5 text-muted-foreground">{repair.item}</p>
                        <p className="leading-5 text-muted-foreground">{repair.customer}</p>
                        <div className="-me-7 mt-3 flex items-center gap-3 text-xs">
                          <DueDay day={repair.due} ready={stage.value === 'ready'} />
                          <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
                            <ListChecksIcon aria-hidden="true" className="size-3.5" />
                            <span className="sr-only">Checks done: </span>
                            <span dir="ltr" className="inline-flex">
                              <NumberTicker value={done} />/{repair.steps.length}
                            </span>
                          </span>
                          <span className="ms-auto flex">
                            <Person name={repair.who} />
                          </span>
                        </div>
                        <KanbanMenu>
                          <DropdownMenuItem onClick={() => card(id)?.querySelector<HTMLButtonElement>('[data-open]')?.click()}>
                            <PanelTopOpenIcon aria-hidden="true" />
                            Open repair
                          </DropdownMenuItem>
                        </KanbanMenu>
                      </KanbanCard>
                    );
                  })}
                </KanbanCards>
              </KanbanColumn>
            ))}
          </Kanban>
          {count === 0 ? (
            <Empty className="mt-3">
              <EmptyMedia>
                <EmptyArt name="search" />
              </EmptyMedia>
              <EmptyTitle render={<h3 />}>No repairs match</EmptyTitle>
              <EmptyDescription>Try another name, or show everyone and any date.</EmptyDescription>
              <EmptyActions>
                <Button variant="outline" onClick={() => filter({ query: '', who: [], due: 'all' })}>
                  Show all repairs
                </Button>
              </EmptyActions>
            </Empty>
          ) : null}
        </section>
      </div>

      <Dialog
        handle={details}
        open={open !== null}
        onOpenChange={(next, event) => {
          const id = next ? (event.trigger?.getAttribute('data-repair') ?? null) : null;
          setOpen(id);
          // Kept while the window closes, so it does not empty on the way out.
          if (id) setShown(id);
        }}
      >
        <DialogContent finalFocus={() => (shown ? card(shown) : null)}>
          {current ? <RepairDetails key={current.id} repair={current} stage={stageOf(current.id)} onSave={save} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <NewRepair onAdd={add} />
        </DialogContent>
      </Dialog>
      <Toaster />
    </main>
  );
}
