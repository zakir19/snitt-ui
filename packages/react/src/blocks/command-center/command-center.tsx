'use client';

import { useEffect, useRef, useState } from 'react';
import { PackagePlusIcon, PrinterIcon, TagIcon, WrenchIcon, ZapIcon } from 'lucide-react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Avatar } from '@snitt-ui/react/avatar';
import {
  Command,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandList,
  type CommandEntry,
} from '@snitt-ui/react/command';
import { useDebouncedValue } from '@snitt-ui/react/hooks/use-debounced-value';
import { useHotkey } from '@snitt-ui/react/hooks/use-hotkey';
import { Item, ItemContent, ItemGroup, ItemMedia, ItemTitle } from '@snitt-ui/react/item';
import { Kbd } from '@snitt-ui/react/kbd';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Sparkline } from '@snitt-ui/react/sparkline';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { Swap } from '@snitt-ui/react/swap';
import { answerFor, answers, people, type Answer } from './data.ts';

interface Done {
  id: number;
  doing: string;
  done: string;
  ready: boolean;
}

/** What the question came to, between the field and the things to do about it. */
function Answered({ answer }: { answer: Answer }) {
  return (
    <div className="px-2 pt-2">
      <section aria-label="Answer" className="rounded-2xl bg-block p-4">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <NumberTicker value={answer.figure} className="text-3xl font-semibold tracking-tight" />
          <span className="text-base text-muted-foreground">{answer.says}</span>
        </p>
        {answer.trend ? <Sparkline label="Sales by the hour today" data={answer.trend} className="mt-3 h-12 w-full" /> : null}
        <ul key={answer.topic} className="mt-3 grid gap-1.5 transition-opacity duration-200 starting:opacity-0">
          {answer.rows.map(([what, detail]) => (
            <li key={what} className="flex flex-wrap justify-between gap-x-4">
              <span dir="auto">{what}</span>
              <span dir="auto" className="text-muted-foreground tabular-nums">{detail}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function CommandCenter() {
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>(['print', 'aksel']);
  const [log, setLog] = useState<Done[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const serial = useRef(0);
  const timers = useRef(new Set<number>());

  const settled = useDebouncedValue(query, 220);
  // Clearing the field takes the answer away at once; only asking takes a moment.
  const answer = query.trim() ? answerFor(settled) : undefined;
  const looking = answerFor(query)?.topic !== answerFor(settled)?.topic && query.trim() !== '';

  useEffect(() => {
    prepareAnnouncer();
    const running = timers.current;
    return () => running.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const spoken = answer ? `${new Intl.NumberFormat('en-US').format(answer.figure)} ${answer.says}` : '';
  useEffect(() => {
    if (spoken) announce(spoken);
  }, [spoken]);

  useHotkey('mod+k', () => field.current?.focus());

  const run = (doing: string, done: string): void => {
    const id = (serial.current += 1);
    setLog((all) => [{ id, doing, done, ready: false }, ...all].slice(0, 4));
    setQuery('');
    announce(doing);
    timers.current.add(
      window.setTimeout(() => {
        setLog((all) => all.map((item) => (item.id === id ? { ...item, ready: true } : item)));
        announce(done);
      }, 1200),
    );
  };

  const action = (value: string, label: string, doing: string, done: string): CommandEntry => ({
    value,
    label,
    onSelect: () => run(doing, done),
  });

  const commands: CommandEntry[] = [
    ...(answer
      ? [
          {
            ...action(`next-${answer.topic}`, answer.next.label, answer.next.doing, answer.next.done),
            group: 'Next',
            icon: <ZapIcon />,
            // Whatever was typed finds it, so Enter does the obvious thing.
            keywords: [query.trim()],
          },
        ]
      : []),
    {
      value: 'order',
      label: 'New order',
      group: 'Actions',
      icon: <PackagePlusIcon />,
      keywords: ['create', 'sell'],
      commands: people.slice(3).map((person) =>
        action(`order-${person.id}`, person.name, `Starting an order for ${person.name}`, `Draft order for ${person.name} saved`),
      ),
    },
    {
      ...action('print', 'Print packing slips', 'Printing 12 packing slips', '12 packing slips sent to the printer'),
      group: 'Actions',
      icon: <PrinterIcon />,
      keywords: ['pack', 'warehouse'],
    },
    {
      value: 'repair',
      label: 'Book a repair',
      group: 'Actions',
      icon: <WrenchIcon />,
      keywords: ['workshop', 'mend'],
      commands: ['Tent', 'Jacket', 'Boots'].map((thing) =>
        action(`repair-${thing}`, thing, `Booking a ${thing.toLowerCase()} repair`, `${thing} repair booked with Jonas`),
      ),
    },
    {
      value: 'discount',
      label: 'Create a discount code',
      group: 'Actions',
      icon: <TagIcon />,
      keywords: ['sale', 'coupon'],
      commands: [10, 15, 20].map((percent) =>
        action(`discount-${percent}`, `${percent} percent off`, `Creating a ${percent} percent code`, `Code SUMMER${percent} is ready`),
      ),
    },
    ...people.map((person): CommandEntry => {
      const first = person.name.split(' ')[0]!;
      return {
        value: person.id,
        label: person.name,
        group: 'People',
        keywords: [person.role],
        icon: <Avatar name={person.name} aria-hidden="true" className="-m-[3px] [--snitt-avatar-size:1.375rem] text-[0.625rem]" />,
        commands: [
          action(`${person.id}-message`, `Message ${first}`, `Sending to ${first}`, `Message sent to ${first}`),
          action(`${person.id}-orders`, `Show orders for ${first}`, `Finding orders for ${first}`, `Orders for ${first} opened`),
          action(`${person.id}-call`, `Call ${first}`, `Calling ${first}`, `Call with ${first} noted`),
        ],
      };
    }),
  ];

  const ask = (words: string): void => {
    setQuery(words);
    field.current?.focus();
  };

  return (
    <main className="min-h-dvh bg-background px-3 py-10 text-foreground sm:px-6 sm:py-16">
      <div className="mx-auto grid max-w-2xl gap-8">
        <header className="px-2">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">Good morning, Maja</h1>
          <p className="mt-1 text-muted-foreground">Ask about the shop, or say what should happen.</p>
        </header>

        <Command
          items={commands}
          query={query}
          onQueryChange={setQuery}
          loading={looking}
          recent={recent}
          onRecentChange={setRecent}
          labels={{ input: 'Ask or run a command', empty: 'Nothing matches. Try late, sales, returns or a name.' }}
          className="rounded-3xl bg-popover shadow-lg [--command-height:30rem]"
        >
          <CommandInput ref={field} placeholder="Try “late orders” or a name" className="h-16 text-lg sm:text-lg" />
          {/* The card takes the height of what it has to say, with a spring. */}
          <AutoHeight className="shrink-0">
            {answer ? <Answered answer={answer} /> : null}
            <CommandList className="h-auto max-h-(--command-height)" />
            <CommandEmpty className="h-32" />
          </AutoHeight>
          <CommandFooter>
            <span className="flex items-center gap-1.5">
              <Kbd keys="arrowup" />
              <Kbd keys="arrowdown" />
              move
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd keys="enter" />
              run
            </span>
            <span className="ms-auto flex items-center gap-1.5">
              <Kbd keys="mod+k" />
              come back here
            </span>
          </CommandFooter>
        </Command>

        <div className="grid items-start gap-8 sm:grid-cols-2 sm:gap-5">
          <section aria-labelledby="needs-title" className="grid gap-2">
            <h2 id="needs-title" className="px-3 text-sm font-semibold">
              Needs you today
            </h2>
            <ItemGroup aria-labelledby="needs-title">
              {answers
                .filter((item) => item.topic === 'late' || item.topic === 'returns' || item.topic === 'stock')
                .map((item) => (
                  <Item key={item.topic} size="sm" render={<button type="button" onClick={() => ask(item.triggers[0]!)} />}>
                    <ItemContent>
                      <ItemTitle className="whitespace-normal">
                        {item.figure} {item.says}
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                ))}
            </ItemGroup>
          </section>
          <section aria-labelledby="done-title" className="grid gap-2">
            <h2 id="done-title" className="px-3 text-sm font-semibold">
              Done just now
            </h2>
            {log.length ? (
              <ItemGroup aria-labelledby="done-title">
                {log.map((item) => (
                  <Item key={item.id} size="sm">
                    <ItemMedia variant="icon">
                      <StatusIcon status={item.ready ? 'success' : 'pending'} className="size-5" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="whitespace-normal">
                        <Swap value={item.ready}>{item.ready ? item.done : item.doing}</Swap>
                      </ItemTitle>
                    </ItemContent>
                  </Item>
                ))}
              </ItemGroup>
            ) : (
              <p className="px-3 py-2.5 text-sm text-muted-foreground">Nothing yet. What you run shows up here.</p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
