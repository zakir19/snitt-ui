'use client';

import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import {
  CarIcon,
  ClockIcon,
  CoffeeIcon,
  FlagIcon,
  HandIcon,
  HeartIcon,
  LeafIcon,
  LightbulbIcon,
  SmileIcon,
  TrophyIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  createContext,
  memo,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../popover/popover.tsx';
import { EMOJI, type Emoji } from './emoji-data.ts';

const defaultLabels = defineLabels({
  search: 'Search emoji',
  placeholder: 'Search',
  groups: 'Emoji groups',
  list: 'Emoji',
  hint: 'Pick an emoji',
  empty: 'No emoji found. Try a shorter word.',
  results: { other: '{count} emoji found' },
  tone: 'Skin tone',
  tone0: 'Default',
  tone1: 'Light',
  tone2: 'Medium light',
  tone3: 'Medium',
  tone4: 'Medium dark',
  tone5: 'Dark',
  recent: 'Recently used',
  smileys: 'Smileys',
  people: 'People and hands',
  nature: 'Animals and nature',
  food: 'Food and drink',
  activity: 'Activities',
  travel: 'Travel and places',
  objects: 'Objects',
  symbols: 'Symbols',
  flags: 'Flags',
});

export type EmojiPickerLabels = typeof defaultLabels;
/** 0 is the default yellow, 1 to 5 go from light to dark. */
export type SkinTone = 0 | 1 | 2 | 3 | 4 | 5;

const ICONS: Record<string, LucideIcon> = {
  recent: ClockIcon,
  smileys: SmileIcon,
  people: HandIcon,
  nature: LeafIcon,
  food: CoffeeIcon,
  activity: TrophyIcon,
  travel: CarIcon,
  objects: LightbulbIcon,
  symbols: HeartIcon,
  flags: FlagIcon,
};

const TONES: readonly SkinTone[] = [0, 1, 2, 3, 4, 5];
const MODIFIERS = /[\u{1F3FB}-\u{1F3FF}]/gu;

/** Puts a skin tone on an emoji that takes one. */
function withTone(item: Emoji, tone: SkinTone): string {
  if (!tone || !item.tones) return item.emoji;
  const [first = '', ...rest] = [...item.emoji];
  // The presentation selector gives way to the modifier.
  if (rest[0] === '\uFE0F') rest.shift();
  return first + String.fromCodePoint(0x1f3fa + tone) + rest.join('');
}

const bare = (emoji: string): string => emoji.replace(MODIFIERS, '').replace('\uFE0F', '');

/** Every word typed has to start a word of the name or keywords. */
function search(data: readonly Emoji[], query: string): Emoji[] {
  const wanted = query.toLowerCase().split(/\s+/).filter(Boolean);
  return data.filter((item) => {
    if (item.emoji === query.trim()) return true;
    const words = `${item.name} ${item.keywords ?? ''}`.toLowerCase().split(/\s+/);
    return wanted.every((start) => words.some((word) => word.startsWith(start)));
  });
}

// Storage can be missing or refuse, as in private windows.
function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Not remembering is fine.
  }
}

const never = (): (() => void) => () => {};

interface Section {
  id: string;
  title: string;
  items: readonly Emoji[];
}

/** What the pointer or focus is on. Kept outside React state so moving does not render the grid again. */
function createPreview() {
  let value: { emoji: string; name: string } | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: typeof value) {
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

interface PickerState {
  labels: EmojiPickerLabels;
  columns: number;
  query: string;
  setQuery: (query: string) => void;
  sections: readonly Section[];
  /** The groups that have a tab. */
  tabs: readonly { id: string; title: string; first: string }[];
  results: number;
  tone: SkinTone;
  setTone: (tone: SkinTone) => void;
  active: string;
  setActive: (group: string) => void;
  pick: (emoji: string) => void;
  preview: ReturnType<typeof createPreview>;
  input: RefObject<HTMLInputElement | null>;
  list: RefObject<HTMLDivElement | null>;
  id: string;
}

const PickerContext = createContext<PickerState | null>(null);

function usePicker(): PickerState {
  const state = use(PickerContext);
  if (!state) throw new Error('EmojiPicker parts must be inside <EmojiPicker>.');
  return state;
}

export interface EmojiPickerProps extends ComponentProps<'div'> {
  /** Called with the chosen emoji, skin tone applied, and its entry. */
  onEmojiSelect?: (emoji: string, entry: Emoji) => void;
  /** The emoji to offer. Replaces the built-in set of the 500 or so most used. */
  data?: readonly Emoji[];
  /**
   * Emoji in one row.
   * @default 8
   */
  columns?: number;
  /** The skin tone, when you hold it yourself. */
  skinTone?: SkinTone;
  /**
   * The skin tone before anyone has chosen one.
   * @default 0
   */
  defaultSkinTone?: SkinTone;
  /** Called when a skin tone is chosen. */
  onSkinToneChange?: (tone: SkinTone) => void;
  /** The recently used emoji, newest first, when you keep them yourself. */
  recent?: readonly string[];
  /**
   * Where recent emoji and the skin tone are remembered in this browser.
   * `null` remembers nothing.
   * @default 'snitt-emoji'
   */
  storageKey?: string | null;
  /** Replaces the built-in texts. */
  labels?: Partial<EmojiPickerLabels>;
}

/** Search, groups, skin tones and recent emoji. Leave the children out to get all parts. */
function EmojiPicker({
  onEmojiSelect,
  data = EMOJI,
  columns = 8,
  skinTone,
  defaultSkinTone = 0,
  onSkinToneChange,
  recent: recentProp,
  storageKey = 'snitt-emoji',
  labels: ownLabels,
  className,
  style,
  children,
  ...props
}: EmojiPickerProps) {
  const labels = useLabels('emoji-picker', defaultLabels, ownLabels);
  const locale = useLocale();
  const id = useId();
  const hydrated = useHydrated();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [preview] = useState(createPreview);
  const [query, setQuery] = useState('');
  const [chosenTone, setChosenTone] = useState<SkinTone>();
  const storedTone = useSyncExternalStore(
    never,
    () => (storageKey ? read(`${storageKey}-tone`) : ''),
    () => '',
  );
  const tone = skinTone ?? chosenTone ?? TONES.find((value) => String(value) === storedTone) ?? defaultSkinTone;

  // Read once: a list that reorders under the pointer while you pick is worse than a stale one.
  const stored = useMemo(
    () => (hydrated && storageKey ? read(storageKey).split(' ').filter(Boolean) : []),
    [hydrated, storageKey],
  );
  const recent = recentProp ?? stored;

  const byEmoji = useMemo(() => new Map(data.map((item) => [bare(item.emoji), item])), [data]);
  const groups = useMemo(() => {
    const found = new Map<string, Emoji[]>();
    for (const item of data) {
      const items = found.get(item.group);
      if (items) items.push(item);
      else found.set(item.group, [item]);
    }
    const title = (group: string) => (labels as Record<string, unknown>)[group];
    return [...found].map(([group, items]): Section => {
      const name = title(group);
      return { id: group, title: typeof name === 'string' ? name : group, items };
    });
  }, [data, labels]);

  const recents = useMemo(
    (): Section | null => {
      const items = recent.flatMap((emoji) => {
        const entry = byEmoji.get(bare(emoji));
        // As it was picked, whatever the tone is now.
        return entry ? [{ ...entry, emoji, tones: false }] : [];
      });
      return items.length ? { id: 'recent', title: labels.recent, items: items.slice(0, columns * 2) } : null;
    },
    [recent, byEmoji, labels, columns],
  );

  const found = useMemo(() => (query.trim() ? search(data, query) : null), [data, query]);
  const all = useMemo(() => (recents ? [recents, ...groups] : groups), [recents, groups]);
  const sections = useMemo<readonly Section[]>(
    () => (found ? (found.length ? [{ id: 'results', title: labels.list, items: found }] : []) : all),
    [found, all, labels],
  );
  const tabs = useMemo(
    () => all.map(({ id: group, title, items }) => ({ id: group, title, first: items[0]?.emoji ?? '' })),
    [all],
  );
  const [wanted, setActive] = useState('');
  const active = found ? '' : tabs.some((tab) => tab.id === wanted) ? wanted : (tabs[0]?.id ?? '');

  useEffect(prepareAnnouncer, []);
  const results = found?.length ?? -1;
  useEffect(() => {
    if (results < 0) return;
    announce(results ? fillLabel(locale, labels.results, { count: results }) : labels.empty);
  }, [results, locale, labels]);

  const pick = (emoji: string) => {
    const entry = byEmoji.get(bare(emoji));
    if (!entry) return;
    if (storageKey) {
      const before = read(storageKey).split(' ').filter(Boolean);
      write(storageKey, [emoji, ...before.filter((other) => other !== emoji)].slice(0, 32).join(' '));
    }
    onEmojiSelect?.(emoji, entry);
  };

  const state: PickerState = {
    labels,
    columns,
    query,
    setQuery,
    sections,
    tabs,
    results,
    tone,
    setTone: (next) => {
      setChosenTone(next);
      if (storageKey) write(`${storageKey}-tone`, String(next));
      onSkinToneChange?.(next);
    },
    active,
    setActive,
    pick,
    preview,
    input,
    list,
    id,
  };

  return (
    <PickerContext value={state}>
      <div
        data-slot="emoji-picker"
        className={cn(
          'flex w-[calc(var(--spacing)*9*var(--columns)+var(--spacing)*4)] max-w-full min-w-0 flex-col gap-2 rounded-xl border border-transparent bg-card p-2 text-card-foreground',
          className,
        )}
        style={{ ['--columns' as string]: columns, ...style }}
        {...props}
      >
        {children ?? (
          <>
            <EmojiPickerSearch />
            <EmojiPickerGroups />
            <EmojiPickerList />
            <EmojiPickerFooter />
          </>
        )}
      </div>
    </PickerContext>
  );
}

const cells = (list: HTMLElement | null): HTMLButtonElement[] => [...(list?.querySelectorAll<HTMLButtonElement>('button[data-emoji]') ?? [])];

export interface EmojiPickerSearchProps extends ComponentProps<'input'> {}

/** Finds by name and keyword. Arrow down goes into the grid, Enter takes the first. */
function EmojiPickerSearch({ className, onChange, onKeyDown, ...props }: EmojiPickerSearchProps) {
  const { labels, query, setQuery, input, list, pick, id } = usePicker();
  return (
    <input
      ref={input}
      type="search"
      data-slot="emoji-picker-search"
      aria-label={labels.search}
      aria-controls={`${id}-list`}
      placeholder={labels.placeholder}
      autoComplete="off"
      spellCheck={false}
      value={query}
      onChange={(event) => {
        onChange?.(event);
        setQuery(event.target.value);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || isComposing(event)) return;
        const first = cells(list.current)[0];
        if (event.key === 'ArrowDown' && first) {
          event.preventDefault();
          (cells(list.current).find((cell) => cell.tabIndex === 0) ?? first).focus();
        } else if (event.key === 'Enter') {
          event.preventDefault();
          if (query.trim() && first) pick(first.dataset.emoji!);
        } else if (event.key === 'Escape' && query) {
          // The first Escape empties the field; the next one may close what the picker is in.
          event.preventDefault();
          event.stopPropagation();
          setQuery('');
        }
      }}
      className={cn('sn-well h-9 w-full min-w-0 px-3 text-sm placeholder:text-muted-foreground pointer-coarse:text-base', className)}
      {...props}
    />
  );
}

export interface EmojiPickerGroupsProps extends Omit<ComponentProps<'div'>, 'defaultValue'> {}

/** A tab for each group. The ink marker follows the list as you scroll. */
function EmojiPickerGroups({ className, ...props }: EmojiPickerGroupsProps) {
  const { labels, tabs, active, setActive, setQuery, list } = usePicker();
  const jump = (group: string) => {
    flushSync(() => {
      setQuery('');
      setActive(group);
    });
    const scroller = list.current;
    const section = scroller?.querySelector<HTMLElement>(`[data-group="${CSS.escape(group)}"]`);
    if (!scroller || !section) return;
    scroller.scrollTop = section.offsetTop;
    // A short last group cannot reach the top, so the scroll must not take the choice back.
    scroller.dataset.jumped = String(Math.round(scroller.scrollTop));
  };
  return (
    <ToggleGroup
      data-slot="emoji-picker-groups"
      aria-label={labels.groups}
      value={active ? [active] : []}
      className={cn('relative isolate flex min-w-0', className)}
      {...props}
    >
      {tabs.map((tab) => {
        const Icon = ICONS[tab.id];
        return (
          <Toggle
            key={tab.id}
            value={tab.id}
            aria-label={tab.title}
            onClick={() => jump(tab.id)}
            className="sn-focus-inset sn-target relative grid h-7 min-w-0 flex-1 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground data-pressed:not-in-data-gliding:bg-foreground data-pressed:not-in-data-gliding:text-background forced-colors:data-pressed:bg-[Highlight] forced-colors:data-pressed:text-[HighlightText] forced-colors:data-pressed:forced-color-adjust-none pointer-coarse:h-9"
          >
            {Icon ? <Icon aria-hidden="true" className="size-4" /> : <span aria-hidden="true">{tab.first}</span>}
          </Toggle>
        );
      })}
      <Glider invert match="[data-pressed]" className="rounded-md" />
    </ToggleGroup>
  );
}

const Grid = memo(function Grid({ sections, columns, tone }: { sections: readonly Section[]; columns: number; tone: SkinTone }) {
  return sections.map((section, at) => {
    const rows = Math.ceil(section.items.length / columns);
    return (
      <div
        key={section.id}
        role="rowgroup"
        aria-label={section.title}
        data-group={section.id}
        // Groups out of view are not laid out, so a full set of thousands stays quick.
        className="[content-visibility:auto]"
        style={{ containIntrinsicBlockSize: `auto calc(var(--spacing) * ${7 + rows * 9})` }}
      >
        <div aria-hidden="true" className="sticky top-0 z-1 flex h-7 items-center bg-inherit px-1.5 text-xs font-medium text-muted-foreground">
          <span className="truncate">{section.title}</span>
        </div>
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} role="row" className="grid h-9 grid-cols-[repeat(var(--columns),minmax(0,1fr))]">
            {section.items.slice(row * columns, (row + 1) * columns).map((item, column) => {
              const emoji = withTone(item, tone);
              return (
                <div key={item.emoji} role="gridcell" className="grid min-w-0">
                  <button
                    type="button"
                    data-emoji={emoji}
                    aria-label={item.name}
                    tabIndex={at === 0 && row === 0 && column === 0 ? 0 : -1}
                    className="sn-focus-inset group/cell grid min-w-0 cursor-pointer scroll-mt-7 place-items-center rounded-md text-2xl leading-none data-highlighted:not-in-data-gliding:bg-accent forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]"
                  >
                    {/* The glyph gives under the finger and springs back. */}
                    <span
                      aria-hidden="true"
                      className="[transition:scale_var(--spring-pop)] group-active/cell:scale-75 group-active/cell:duration-75 motion-reduce:transition-none motion-reduce:group-active/cell:scale-100"
                    >
                      {emoji}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  });
});

export interface EmojiPickerListProps extends ComponentProps<'div'> {}

/** The grid itself. It has one tab stop and is walked with the arrows. */
function EmojiPickerList({ className, onScroll, ...props }: EmojiPickerListProps) {
  const { labels, sections, columns, tone, query, active, setActive, pick, preview, list, input, id } = usePicker();
  const lit = useRef<HTMLButtonElement | null>(null);

  const light = (cell: HTMLButtonElement | null) => {
    if (cell === lit.current && cell?.isConnected) return;
    lit.current?.removeAttribute('data-highlighted');
    lit.current = cell;
    cell?.setAttribute('data-highlighted', '');
    preview.set(cell ? { emoji: cell.dataset.emoji!, name: cell.getAttribute('aria-label')! } : null);
  };

  // One tab stop, also after the sections change. While searching, the first
  // result is lit, because Enter takes it.
  useLayoutEffect(() => {
    const all = cells(list.current);
    const stop = all.find((cell) => cell.tabIndex === 0) ?? all[0];
    for (const cell of all) cell.tabIndex = cell === stop ? 0 : -1;
    light(query.trim() ? (all[0] ?? null) : null);
    if (query && list.current) list.current.scrollTop = 0;
    // Only when there is something else to light, not whenever the lighting itself is made anew.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, query]);

  // A new tone changes what the lit cell says.
  useLayoutEffect(() => {
    const cell = lit.current;
    if (cell) preview.set({ emoji: cell.dataset.emoji!, name: cell.getAttribute('aria-label')! });
  }, [tone, preview]);

  const cellOf = (target: EventTarget) => (target as Element).closest<HTMLButtonElement>('button[data-emoji]');

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = cellOf(event.target);
    if (!from) return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('[role=row]')].map(cells);
    const row = rows.findIndex((line) => line.includes(from));
    const column = rows[row]!.indexOf(from);
    const all = rows.flat();
    const at = all.indexOf(from);
    const rtl = event.currentTarget.matches(':dir(rtl)');
    const down = (by: number) => {
      const line = rows[Math.max(0, Math.min(rows.length - 1, row + by))]!;
      return line[Math.min(column, line.length - 1)];
    };
    const whole = event.ctrlKey || event.metaKey;
    let to: HTMLElement | undefined | null;
    switch (event.key) {
      case 'ArrowRight':
        to = all[at + (rtl ? -1 : 1)];
        break;
      case 'ArrowLeft':
        to = all[at + (rtl ? 1 : -1)];
        break;
      case 'ArrowDown':
        to = down(1);
        break;
      case 'ArrowUp':
        to = row === 0 ? input.current : down(-1);
        break;
      case 'PageDown':
        to = down(5);
        break;
      case 'PageUp':
        to = down(-5);
        break;
      case 'Home':
        to = whole ? all[0] : rows[row]![0];
        break;
      case 'End':
        to = whole ? all.at(-1) : rows[row]!.at(-1);
        break;
      default:
        return;
    }
    event.preventDefault();
    to?.focus();
  };

  const spy = () => {
    const scroller = list.current;
    if (!scroller || query) return;
    const top = Math.round(scroller.scrollTop);
    if (scroller.dataset.jumped === String(top)) return;
    delete scroller.dataset.jumped;
    let current: string | undefined;
    for (const section of scroller.querySelectorAll<HTMLElement>('[data-group]')) {
      if (section.offsetTop <= top + 8) current = section.dataset.group;
    }
    if (current && current !== active) setActive(current);
  };

  return (
    <div
      ref={list}
      data-slot="emoji-picker-list"
      id={`${id}-list`}
      // Positioned, so the sections measure from here.
      className={cn('relative h-64 min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain bg-inherit [scrollbar-width:thin]', className)}
      onScroll={(event) => {
        onScroll?.(event);
        spy();
      }}
      {...props}
    >
      {sections.length ? (
        <div
          role="grid"
          aria-label={labels.list}
          className="relative isolate bg-inherit"
          onKeyDown={keys}
          onClick={(event) => {
            const cell = cellOf(event.target);
            if (!cell) return;
            // A key press has no finger to squeeze the glyph, so it gets the spring here.
            if (event.detail === 0) motion(cell.firstElementChild!, { scale: ['0.75', '1'] }, { spring: 'pop' });
            pick(cell.dataset.emoji!);
          }}
          onFocus={(event) => {
            const cell = cellOf(event.target);
            if (!cell) return;
            for (const other of cells(list.current)) if (other.tabIndex === 0) other.tabIndex = -1;
            cell.tabIndex = 0;
            light(cell);
          }}
          onPointerMove={(event: PointerEvent) => {
            const cell = cellOf(event.target);
            if (cell) light(cell);
          }}
          onPointerLeave={(event) => {
            const focused = event.currentTarget.contains(document.activeElement) ? cellOf(document.activeElement!) : null;
            light(focused);
          }}
        >
          <Grid sections={sections} columns={columns} tone={tone} />
          <Glider pace="quick" match="[data-highlighted]" className="rounded-md bg-accent forced-colors:hidden" />
        </div>
      ) : (
        <p data-slot="emoji-picker-empty" className="grid h-full place-content-center px-4 text-center text-sm text-balance text-muted-foreground">
          {labels.empty}
        </p>
      )}
    </div>
  );
}

export interface EmojiPickerFooterProps extends ComponentProps<'div'> {}

/** Names the emoji you are on, large, and holds the skin tone. */
function EmojiPickerFooter({ className, children, ...props }: EmojiPickerFooterProps) {
  const { labels, preview } = usePicker();
  const seen = useSyncExternalStore(preview.subscribe, preview.get, () => null);
  return (
    <div data-slot="emoji-picker-footer" className={cn('flex h-9 min-w-0 items-center gap-2', className)} {...props}>
      {seen ? (
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center text-2xl leading-none">
          {seen.emoji}
        </span>
      ) : null}
      <span aria-hidden="true" className={cn('min-w-0 flex-1 truncate text-sm first-letter:uppercase', !seen && 'px-1.5 text-muted-foreground')}>
        {seen?.name ?? labels.hint}
      </span>
      {children ?? <EmojiPickerSkinTone />}
    </div>
  );
}

const hand: Emoji = { emoji: '✋', name: 'raised hand', group: 'people', tones: true };

export interface EmojiPickerSkinToneProps extends Omit<ComponentProps<'button'>, 'onChange'> {}

/** Shows the tone in use. Press it and the others unfold. */
function EmojiPickerSkinTone({ className, ...props }: EmojiPickerSkinToneProps) {
  const { labels, tone, setTone } = usePicker();
  const [open, setOpen] = useState(false);
  const chosen = useRef<HTMLButtonElement>(null);
  const names = [labels.tone0, labels.tone1, labels.tone2, labels.tone3, labels.tone4, labels.tone5];
  const swatch =
    'sn-focus-inset sn-press grid size-9 cursor-pointer place-items-center rounded-lg text-xl leading-none hover:bg-accent';
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        data-slot="emoji-picker-skin-tone"
        aria-label={`${labels.tone}: ${names[tone]}`}
        className={cn(swatch, 'shrink-0 data-popup-open:bg-accent', className)}
        {...props}
      >
        <span aria-hidden="true">{withTone(hand, tone)}</span>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="w-auto p-1" initialFocus={chosen} aria-label={labels.tone}>
        <ToggleGroup
          aria-label={labels.tone}
          value={[String(tone)]}
          onValueChange={(next) => {
            // Pressing the chosen one again keeps it.
            const value = TONES.find((option) => String(option) === next[0]);
            if (value !== undefined) setTone(value);
            setOpen(false);
          }}
          className="flex"
        >
          {TONES.map((value) => (
            <Toggle
              key={value}
              ref={value === tone ? chosen : undefined}
              value={String(value)}
              aria-label={names[value]}
              className={cn(swatch, 'data-pressed:sn-loose data-pressed:bg-accent')}
            >
              <span aria-hidden="true">{withTone(hand, value)}</span>
            </Toggle>
          ))}
        </ToggleGroup>
      </PopoverContent>
    </Popover>
  );
}

export { EMOJI, EmojiPicker, EmojiPickerFooter, EmojiPickerGroups, EmojiPickerList, EmojiPickerSearch, EmojiPickerSkinTone };
export type { Emoji };
