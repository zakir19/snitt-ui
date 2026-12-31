'use client';

import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { ChevronRightIcon, SearchIcon } from 'lucide-react';
import {
  createContext,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHotkey } from '../../hooks/use-hotkey.ts';
import { motion, travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { formatKeys, Kbd, toAriaKeys, useAppleKeys } from '../kbd/kbd.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { Spinner } from '../spinner/spinner.tsx';

export interface CommandEntry {
  /** A unique id. Recent items are remembered by it. */
  value: string;
  /** What the row says, and the first thing that is searched. */
  label: string;
  /** The heading it sits under. Entries without one come first. */
  group?: string;
  /** Other words people might type for it. They are never shown. */
  keywords?: readonly string[];
  /** A second, quieter line. */
  description?: string;
  icon?: ReactNode;
  /** Shown at the end of the row, such as `mod+d`. Wire the keys up yourself. */
  shortcut?: string;
  disabled?: boolean;
  /** Runs when the row is chosen. */
  onSelect?: () => void;
  /** Rows of a page behind this one. Choosing the row opens it. */
  commands?: readonly CommandEntry[];
}

interface CommandGroupData {
  heading: string;
  items: CommandEntry[];
}

const defaultLabels = defineLabels({
  input: 'Search commands',
  placeholder: 'Search for a command…',
  recent: 'Recent',
  empty: 'Nothing matches. Try a shorter word.',
  searching: 'Searching…',
  results: { one: '{count} result', other: '{count} results' },
  back: 'Back',
  list: 'Results',
  move: 'move',
  goBack: 'back',
  run: 'run',
  close: 'close',
  title: 'Command palette',
});

export type CommandLabels = typeof defaultLabels;

/* ------------------------------------------------------------------ ranking */

/** Lower case without accents, one character for one character, so positions still match the original. */
function fold(text: string): string {
  return Array.from(text, (character) => {
    const bare = character.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    // Anything that would change length stays itself, such as an emoji or a Korean syllable.
    return bare.length === character.length ? bare : character;
  }).join('');
}

function wordsOf(text: string): string[] {
  return fold(text.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2'))
    .split(/[\s\-_/.:,()]+/)
    .filter(Boolean);
}

/** Edits between two short words, where swapping two neighbours counts once. */
function distance(a: string, b: string): number {
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let cost = Math.min((previous[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, (before[j - 2] ?? 0) + 1);
      row[j] = cost;
    }
    before = previous;
    previous = row;
  }
  return previous[b.length] ?? a.length;
}

/** The same word with a slip or two. Short words have to be exact. */
function slip(token: string, word: string): number {
  const allowed = token.length >= 7 ? 2 : token.length >= 3 ? 1 : 0;
  if (!allowed) return 0;
  const best = Math.min(
    ...[-1, 0, 1].map((extra) => distance(token, word.slice(0, token.length + extra))),
  );
  return best <= allowed ? 300 - best * 50 : 0;
}

function scoreText(query: string, text: string): number {
  const folded = fold(text);
  if (folded === query) return 1000;
  if (folded.startsWith(query)) return 900;
  const words = wordsOf(text);
  if (words.some((word) => word.startsWith(query))) return 800;
  if (words.length > 1 && words.map((word) => word[0]).join('').startsWith(query)) return 700;
  if (folded.includes(query)) return query.length > 1 ? 600 : 100;
  return Math.max(0, ...words.map((word) => slip(query, word)));
}

/**
 * How well an entry answers a query: the start of the name, then the start of a
 * word, initials, the middle of a word and at last a spelling slip. Keywords
 * count for a little less than the name. Zero means it does not match.
 */
function scoreCommand(query: string, entry: Pick<CommandEntry, 'label' | 'keywords'>): number {
  const whole = fold(query.trim());
  if (!whole) return 1;
  const texts = [entry.label, ...(entry.keywords ?? [])];
  const best = (part: string) => Math.max(...texts.map((text, index) => scoreText(part, text) * (index ? 0.6 : 1)));
  const tokens = whole.split(/\s+/);
  const together = tokens.length > 1 ? Math.min(...tokens.map(best)) * 0.9 : 0;
  return Math.max(best(whole), together);
}

/** Puts entries under their headings, best first once something has been typed. */
function rankCommands(
  entries: readonly CommandEntry[],
  query: string,
  { filter = true, recent = [], recentHeading = '' }: { filter?: boolean; recent?: readonly string[]; recentHeading?: string } = {},
): CommandGroupData[] {
  const typed = query.trim();
  const groups = new Map<string, { best: number; rows: { entry: CommandEntry; score: number }[] }>();
  const add = (heading: string, entry: CommandEntry, score: number) => {
    const group = groups.get(heading) ?? { best: 0, rows: [] };
    group.best = Math.max(group.best, score);
    group.rows.push({ entry, score });
    groups.set(heading, group);
  };
  const recalled = typed ? [] : recent.flatMap((value) => entries.filter((entry) => entry.value === value));
  for (const entry of recalled) add(recentHeading, entry, 1);
  for (const entry of entries) {
    if (recalled.includes(entry)) continue;
    const score = filter ? scoreCommand(typed, entry) : 1;
    if (score > 0) add(entry.group ?? '', entry, score);
  }
  const list = [...groups].map(([heading, group]) => ({ heading, ...group }));
  if (filter && typed) {
    list.sort((a, b) => b.best - a.best);
    for (const group of list) group.rows.sort((a, b) => b.score - a.score);
  }
  return list.map(({ heading, rows }) => ({ heading, items: rows.map((row) => row.entry) }));
}

/* ------------------------------------------------------------------ context */

interface CommandState {
  labels: CommandLabels;
  query: string;
  groups: CommandGroupData[];
  pages: CommandEntry[];
  loading: boolean;
  /** How the highlight last moved: only a pointer makes it glide. */
  reason: MutableRefObject<string>;
  /** Set when the page is about to change, so the new list can slide in. */
  slide: MutableRefObject<number>;
  back: (byPointer: boolean) => void;
  clear: () => void;
  choose: (entry: CommandEntry, byPointer: boolean) => void;
}

const CommandContext = createContext<CommandState | null>(null);
const HighlightContext = createContext<CommandEntry | undefined>(undefined);
const CommandDialogContext = createContext<{ close: (instant: boolean) => void } | null>(null);

function useCommand(): CommandState {
  const state = use(CommandContext);
  if (!state) throw new Error('Command parts must be inside <Command>.');
  return state;
}

/* --------------------------------------------------------------------- root */

export interface CommandProps extends Omit<ComponentProps<'div'>, 'onSelect'> {
  /** The commands on the first page. */
  items: readonly CommandEntry[];
  /** What has been typed, when you hold it yourself. */
  query?: string;
  /**
   * What the field starts with.
   * @default ''
   */
  defaultQuery?: string;
  /** Called with every change of what is typed. Start your search here. */
  onQueryChange?: (query: string) => void;
  /**
   * Narrows and orders the items as people type. Turn it off when your server
   * already did.
   * @default true
   */
  filter?: boolean;
  /**
   * A search is under way. The rows on screen stay until the new ones arrive.
   * @default false
   */
  loading?: boolean;
  /** Values of the entries used last, newest first. They lead the first page. */
  recent?: readonly string[];
  /** Called with the new list of recent values after a row is chosen. */
  onRecentChange?: (recent: string[]) => void;
  /** Called after any row is chosen. */
  onRun?: (entry: CommandEntry) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<CommandLabels>;
}

/** The palette itself. It works in the page or inside a `CommandDialog`. */
function Command({
  items,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  filter = true,
  loading = false,
  recent,
  onRecentChange,
  onRun,
  labels: ownLabels,
  className,
  children,
  ...props
}: CommandProps) {
  const labels = useLabels('command', defaultLabels, ownLabels);
  const dialog = use(CommandDialogContext);
  const [query, setQuery] = useControllableState({ value: queryProp, defaultValue: defaultQuery, onChange: onQueryChange });
  const [trail, setTrail] = useState<string[]>([]);
  const [highlighted, setHighlighted] = useState<CommandEntry>();
  const reason = useRef('none');
  const slide = useRef(0);

  // Pages are looked up by value, so rows that arrive later still show.
  const pages: CommandEntry[] = [];
  let entries = items;
  for (const value of trail) {
    const page = entries.find((entry) => entry.value === value);
    if (!page?.commands) break;
    pages.push(page);
    entries = page.commands;
  }
  const groups = rankCommands(entries, query, {
    filter,
    recent: pages.length ? [] : recent,
    recentHeading: labels.recent,
  });

  const go = (next: string[], direction: number, byPointer: boolean) => {
    slide.current = byPointer ? direction : 0;
    setTrail(next);
    setQuery('');
  };
  const state: CommandState = {
    labels,
    query,
    groups,
    pages,
    loading,
    reason,
    slide,
    back: (byPointer) => go(trail.slice(0, -1), -1, byPointer),
    clear: () => setQuery(''),
    choose: (entry, byPointer) => {
      if (entry.commands) {
        go([...trail, entry.value], 1, byPointer);
        return;
      }
      entry.onSelect?.();
      onRun?.(entry);
      onRecentChange?.([entry.value, ...(recent ?? []).filter((value) => value !== entry.value)].slice(0, 4));
      dialog?.close(!byPointer);
    },
  };

  return (
    <CommandContext value={state}>
      <HighlightContext value={highlighted}>
        <AutocompletePrimitive.Root
          inline
          open
          mode="none"
          autoHighlight="always"
          keepHighlight
          items={groups}
          filter={null}
          itemToStringValue={(entry) => entry.label}
          value={query}
          onValueChange={(next, details) => {
            // Choosing a row must not write its name into the search field.
            if (details.reason !== 'item-press') setQuery(next);
          }}
          onItemHighlighted={(entry, details) => {
            reason.current = details.reason;
            setHighlighted(entry);
          }}
        >
          <div
            data-slot="command"
            className={cn('flex min-h-0 w-full flex-col overflow-hidden text-sm text-popover-foreground', className)}
            {...props}
          >
            {children}
          </div>
        </AutocompletePrimitive.Root>
      </HighlightContext>
    </CommandContext>
  );
}

/* ------------------------------------------------------------------- input */

export interface CommandInputProps extends Omit<AutocompletePrimitive.Input.Props, 'className'> {
  className?: string;
}

/** The search field. Backspace in an empty field goes back a page. */
function CommandInput({ className, placeholder, onKeyDown, ...props }: CommandInputProps) {
  const { labels, query, pages, loading, back, clear, groups } = useCommand();
  const locale = useLocale();
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);
  const page = pages.at(-1);
  return (
    <>
      <div data-slot="command-input-row" className="flex shrink-0 items-center gap-2.5 px-4">
        <span className="grid size-4 shrink-0 place-items-center text-muted-foreground" aria-hidden="true">
          {loading ? <Spinner label="" /> : <SearchIcon className="size-4" />}
        </span>
        {page ? (
          <button
            type="button"
            data-slot="command-page"
            aria-label={`${labels.back}: ${page.label}`}
            onClick={(event) => {
              // The chip is about to go. Focus goes to the field, not to the page.
              event.currentTarget.parentElement?.querySelector<HTMLElement>('[data-slot=command-input]')?.focus();
              back(event.detail > 0);
            }}
            className="sn-press sn-focus sn-target relative max-w-40 shrink-0 cursor-pointer truncate rounded-md border border-transparent bg-block px-2 py-0.5 text-xs font-medium text-secondary-foreground"
          >
            {page.label}
          </button>
        ) : null}
        <AutocompletePrimitive.Input
          data-slot="command-input"
          aria-label={labels.input}
          placeholder={placeholder ?? labels.placeholder}
          autoComplete="off"
          spellCheck={false}
          className={cn(
            // The caret is the focus indicator: this field is the only place focus goes.
            'h-12 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm', // lint-ok: outline - the caret shows focus and nothing else takes it
            className,
          )}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            const goesBack = pages.length > 0 && query === '' && (event.key === 'Backspace' || event.key === 'Escape');
            // Escape takes one thing away at a time: what was typed, the page, then the dialog.
            const clears = event.key === 'Escape' && query !== '';
            if (goesBack || clears) {
              event.preventDefault();
              event.stopPropagation();
              event.preventBaseUIHandler();
              if (clears) clear();
              else back(false);
            }
          }}
          {...props}
        />
      </div>
      <div className="sn-slice" />
      <AutocompletePrimitive.Status className="sr-only">
        {loading ? labels.searching : query.trim() && count ? fillLabel(locale, labels.results, { count }) : ''}
      </AutocompletePrimitive.Status>
    </>
  );
}

/* -------------------------------------------------------------------- list */

export interface CommandBodyProps extends ComponentProps<'div'> {}

/** Holds the list and a `CommandPreview` side by side. */
function CommandBody({ className, ...props }: CommandBodyProps) {
  return <div data-slot="command-body" className={cn('flex min-h-0 flex-1', className)} {...props} />;
}

export interface CommandListProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Draws one row. Leave it out to draw each entry with `CommandItem`. */
  children?: (entry: CommandEntry) => ReactNode;
}

/** The rows, under their headings, with one highlight that moves between them. */
function CommandList({ className, children = (entry) => <CommandItem key={entry.value} value={entry} />, ref, ...props }: CommandListProps) {
  const { labels, pages, reason, slide, query } = useCommand();
  const scroller = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => mergeRefs(scroller, ref), [ref]);
  const content = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const depth = pages.length;

  useLayoutEffect(() => {
    const box = content.current;
    const plate = highlight.current;
    if (!box || !plate) return;
    let last: number | undefined;
    const place = () => {
      const row = box.querySelector<HTMLElement>('[data-slot=command-item][data-highlighted]');
      plate.style.opacity = row ? '1' : '0';
      if (!row) {
        last = undefined;
        return;
      }
      const top = row.offsetTop;
      plate.style.top = `${top}px`;
      plate.style.height = `${row.offsetHeight}px`;
      // It glides for a pointer and jumps for the keyboard and for new results.
      if (last !== undefined && last !== top && reason.current === 'pointer') {
        travel(plate, 'translate', [0, last - top], { spring: { bounce: 0, duration: 170 } });
      } else plate.getAnimations().forEach((animation) => animation.cancel());
      last = top;
    };
    place();
    const changes = new MutationObserver(place);
    changes.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-highlighted'] });
    return () => changes.disconnect();
  }, [reason]);

  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [query, depth]);

  useLayoutEffect(() => {
    const direction = slide.current;
    slide.current = 0;
    const box = content.current;
    if (!direction || !box) return;
    const from = direction * (box.matches(':dir(rtl)') ? -12 : 12);
    motion(box, { translate: [`${from}px 0`, '0px 0'], opacity: [0, 1] }, { spring: 'move' });
  }, [depth, slide]);

  return (
    <div
      ref={refs}
      data-slot="command-list"
      className={cn(
        'h-(--command-height,20rem) min-w-0 flex-auto overflow-x-clip overflow-y-auto overscroll-contain has-[[data-slot=command-rows]:empty]:hidden',
        className,
      )}
      {...props}
    >
      <div ref={content} className="relative isolate p-2">
        <span
          ref={highlight}
          aria-hidden="true"
          data-slot="command-highlight"
          className="pointer-events-none absolute inset-x-2 -z-1 rounded-lg bg-accent opacity-0 forced-colors:hidden"
        />
        <AutocompletePrimitive.List data-slot="command-rows" aria-label={labels.list}>
          {(group: CommandGroupData) => (
            <CommandGroup key={group.heading} heading={group.heading} items={group.items}>
              <AutocompletePrimitive.Collection>{children}</AutocompletePrimitive.Collection>
            </CommandGroup>
          )}
        </AutocompletePrimitive.List>
      </div>
    </div>
  );
}

export interface CommandGroupProps extends Omit<AutocompletePrimitive.Group.Props, 'className'> {
  /** The name of the group. Leave it empty for none. */
  heading?: ReactNode;
  className?: string;
}

/** Rows that belong together. `CommandList` makes these from each entry’s `group`. */
function CommandGroup({ heading, className, children, ...props }: CommandGroupProps) {
  return (
    <AutocompletePrimitive.Group data-slot="command-group" className={cn('not-first:pt-2', className)} {...props}>
      {heading ? (
        <AutocompletePrimitive.GroupLabel
          data-slot="command-group-heading"
          className="px-3 py-1.5 text-xs font-medium text-muted-foreground select-none"
        >
          {heading}
        </AutocompletePrimitive.GroupLabel>
      ) : null}
      {children}
    </AutocompletePrimitive.Group>
  );
}

/** The name with the typed part in bold, so it shows why the row is there. */
function mark(text: string, query: string): ReactNode {
  const needle = fold(query.trim());
  const at = needle ? fold(text).indexOf(needle) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span data-slot="command-match" className="font-semibold">
        {text.slice(at, at + needle.length)}
      </span>
      {text.slice(at + needle.length)}
    </>
  );
}

export interface CommandItemProps extends Omit<AutocompletePrimitive.Item.Props, 'className' | 'value' | 'onSelect'> {
  /** The entry this row stands for. */
  value: CommandEntry;
  className?: string;
}

/** One command. Give it children to draw it your own way. */
function CommandItem({ value, className, children, onClick, ...props }: CommandItemProps) {
  const { query, choose } = useCommand();
  const apple = useAppleKeys();
  return (
    <AutocompletePrimitive.Item
      data-slot="command-item"
      value={value}
      disabled={value.disabled}
      aria-keyshortcuts={value.shortcut ? toAriaKeys(value.shortcut, apple) : undefined}
      className={cn(
        'flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 outline-none select-none data-highlighted:text-accent-foreground', // lint-ok: outline - focus stays in the field, the highlight shows the row
        'data-disabled:cursor-not-allowed data-disabled:opacity-50 pointer-coarse:min-h-11',
        'forced-colors:data-highlighted:bg-[Highlight] forced-colors:data-highlighted:text-[HighlightText] forced-colors:data-highlighted:forced-color-adjust-none',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        choose(value, event.detail > 0);
      }}
      {...props}
    >
      {children ?? (
        <>
          {value.icon ? (
            <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center text-muted-foreground in-data-highlighted:text-inherit">
              {value.icon}
            </span>
          ) : null}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate">{mark(value.label, query)}</span>
            {value.description ? ' ' : null}
            {value.description ? (
              <span className="truncate text-xs leading-4 text-muted-foreground in-data-highlighted:text-accent-foreground">{value.description}</span>
            ) : null}
          </span>
          {value.shortcut ? <CommandShortcut>{formatKeys(value.shortcut, apple).join(apple ? '' : '+')}</CommandShortcut> : null}
          {value.commands ? <ChevronRightIcon aria-hidden="true" className="text-muted-foreground in-data-highlighted:text-inherit rtl:-scale-x-100" /> : null}
        </>
      )}
    </AutocompletePrimitive.Item>
  );
}

/** The keys for a command, at the end of its row. */
function CommandShortcut({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="command-shortcut"
      aria-hidden="true"
      className={cn('ms-auto shrink-0 text-xs tracking-widest text-muted-foreground in-data-highlighted:text-accent-foreground', className)}
      {...props}
    />
  );
}

export interface CommandEmptyProps extends Omit<AutocompletePrimitive.Empty.Props, 'className'> {
  className?: string;
}

/** What to say when nothing matches. It takes the list’s height, so nothing jumps. */
function CommandEmpty({ className, children, ...props }: CommandEmptyProps) {
  const { labels, loading } = useCommand();
  return (
    <AutocompletePrimitive.Empty
      data-slot="command-empty"
      className={cn('grid h-(--command-height,20rem) min-w-0 flex-1 place-content-center px-6 text-center text-muted-foreground empty:hidden', className)}
      {...props}
    >
      {loading ? labels.searching : (children ?? labels.empty)}
    </AutocompletePrimitive.Empty>
  );
}

/** Cuts the list between rows you wrote by hand. */
function CommandSeparator({ className, ...props }: ComponentProps<'div'>) {
  return <div role="separator" data-slot="command-separator" className={cn('sn-slice my-2', className)} {...props} />;
}

export interface CommandPreviewProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Draws more about the highlighted entry. */
  children: (entry: CommandEntry) => ReactNode;
}

/** A closer look at the highlighted row. It is left out on a phone. */
function CommandPreview({ className, children, ...props }: CommandPreviewProps) {
  const entry = use(HighlightContext);
  return (
    <div
      data-slot="command-preview"
      className={cn('m-2 ms-0 w-56 shrink-0 overflow-y-auto rounded-xl bg-muted p-4 text-foreground max-sm:hidden', className)}
      {...props}
    >
      {entry ? children(entry) : null}
    </div>
  );
}

/** A line of hints under the list. Give it children to say something else. */
function CommandFooter({ className, children, ...props }: ComponentProps<'div'>) {
  const { labels, pages } = useCommand();
  return (
    <>
      <div className="sn-slice pointer-coarse:hidden" />
      <div
        data-slot="command-footer"
        className={cn('flex shrink-0 pointer-coarse:hidden flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-xs text-muted-foreground', className)}
        {...props}
      >
        {children ?? (
          <>
            <span className="flex items-center gap-1.5">
              <Kbd keys="arrowup" />
              <Kbd keys="arrowdown" />
              {labels.move}
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd keys="enter" />
              {labels.run}
            </span>
            {pages.length ? (
              <span className="flex items-center gap-1.5">
                <Kbd keys="backspace" />
                {labels.goBack}
              </span>
            ) : null}
            <span className="ms-auto flex items-center gap-1.5">
              <Kbd keys="escape" />
              {labels.close}
            </span>
          </>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ dialog */

export interface CommandDialogProps {
  /** Whether it is open, when you hold that yourself. */
  open?: boolean;
  /**
   * Whether it starts open.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * The shortcut that opens and closes it. `false` turns it off.
   * @default 'mod+k'
   */
  hotkey?: string | false;
  /** Names the dialog for screen readers. */
  title?: string;
  /** A `CommandDialogTrigger`, and a `Command` for the window. */
  children?: ReactNode;
  /** A button that opens it, so it does not depend on knowing the shortcut. */
  trigger?: DialogPrimitive.Trigger.Props['render'];
  className?: string;
}

/** The palette in a window near the top of the screen. It opens at once from the keyboard. */
function CommandDialog({ open: openProp, defaultOpen = false, onOpenChange, hotkey = 'mod+k', title, children, trigger, className }: CommandDialogProps) {
  const labels = useLabels('command', defaultLabels);
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [instant, setInstant] = useState(false);
  useHotkey(
    hotkey || 'mod+k',
    () => {
      setInstant(true);
      setOpen((current) => !current);
    },
    { enabled: hotkey !== false },
  );
  const fade = cn('transition-opacity duration-100 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:opacity-0', instant && 'transition-none');
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next, details) => {
        setInstant(details.reason === 'escape-key' || ('detail' in details.event && details.event.detail === 0));
        setOpen(next);
      }}
    >
      {trigger ? <DialogPrimitive.Trigger data-slot="command-dialog-trigger" render={trigger} /> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop data-slot="command-backdrop" className={cn('fixed inset-0 z-50 bg-overlay', fade)} />
        <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex h-dvh items-start justify-center p-2 sm:px-6 sm:pt-[12vh]">
          <DialogPrimitive.Popup
            data-slot="command-dialog"
            className={cn(
              'flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-transparent bg-popover text-popover-foreground shadow-xl outline-none', // lint-ok: outline - focus goes to the search field
              'has-[[data-slot=command-preview]]:max-w-2xl',
              fade,
              className,
            )}
          >
            <DialogPrimitive.Title className="sr-only">{title ?? labels.title}</DialogPrimitive.Title>
            <CommandDialogContext
              value={{
                close: (quick) => {
                  setInstant(quick);
                  setOpen(false);
                },
              }}
            >
              {children}
            </CommandDialogContext>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export {
  Command,
  CommandBody,
  CommandDialog,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPreview,
  CommandSeparator,
  CommandShortcut,
  rankCommands,
  scoreCommand,
};
