'use client';

import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { collator } from '../../lib/intl.ts';
import { isApplePlatform, isComposing } from '../../lib/keys.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Swap } from '../swap/swap.tsx';
import {
  checkStates,
  childrenOf,
  isBranch,
  toggleCheck,
  type CheckState,
  type Loaded,
  type TreeMove,
  type TreeNode,
} from './tree.ts';

const defaultLabels = defineLabels({
  loading: 'Loading',
  failed: 'Could not load. Try again',
  empty: 'Nothing here',
  rename: 'New name for {name}',
  cut: '{name} cut. Go to a folder and press {key} V. Escape cancels.',
  cancelled: 'Move cancelled',
  moved: '{name} moved to {folder}',
  movedToTop: '{name} moved to the top level',
});

export type TreeViewLabels = typeof defaultLabels;
export type TreeSelectionMode = 'none' | 'single' | 'multiple';

export interface TreeItemProps {
  /** Unique in the whole tree. */
  value: string;
  /** The name in the row. */
  label: string;
  /** Shown before the label. */
  icon?: ReactNode;
  /** Shown instead of `icon` while the branch is open. */
  expandedIcon?: ReactNode;
  /** Quiet text at the end of the row. */
  meta?: ReactNode;
  /** Cannot be chosen, ticked or moved. */
  disabled?: boolean;
  /** True for a branch whose children `loadChildren` fetches. */
  hasChildren?: boolean;
  /** More `TreeItem`s. */
  children?: ReactNode;
}

/** One row, written as JSX instead of data. Nest them to make branches. */
function TreeItem(_props: TreeItemProps): null {
  return null;
}

function toNodes(children: ReactNode): TreeNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<TreeItemProps>(child)) return [];
    if (child.type === Fragment) return toNodes(child.props.children);
    if (child.type !== TreeItem) return [];
    const { value, children: inner, ...rest } = child.props;
    const nested = toNodes(inner);
    return [{ ...rest, id: value, children: nested.length ? nested : undefined }];
  });
}

interface Row {
  key: string;
  node: TreeNode;
  level: number;
  parent: TreeNode | null;
  position: number;
  size: number;
  branch: boolean;
  open: boolean;
  /** A stand-in under a branch that has nothing to show yet. */
  status?: 'loading' | 'failed' | 'empty';
}

function visibleRows(
  nodes: TreeNode[],
  expanded: ReadonlySet<string>,
  loaded: Loaded,
  failed: ReadonlySet<string>,
  level = 1,
  parent: TreeNode | null = null,
  rows: Row[] = [],
): Row[] {
  nodes.forEach((node, index) => {
    const branch = isBranch(node, loaded);
    const open = branch && expanded.has(node.id);
    rows.push({ key: node.id, node, level, parent, position: index + 1, size: nodes.length, branch, open });
    if (!open) return;
    const children = childrenOf(node, loaded);
    if (children?.length) visibleRows(children, expanded, loaded, failed, level + 1, node, rows);
    else {
      const status = children ? 'empty' : failed.has(node.id) ? 'failed' : 'loading';
      rows.push({
        key: `${node.id}:status`,
        node: { id: `${node.id}:status`, label: '' },
        level: level + 1,
        parent: node,
        position: 1,
        size: 1,
        branch: false,
        open: false,
        status,
      });
    }
  });
  return rows;
}

/** The chevron is one line that bends from pointing along to pointing down. */
function Chevron({ open }: { open: boolean }) {
  const path = open ? 'M4.5 6.25L8 9.75L11.5 6.25' : 'M6.25 4.5L9.75 8L6.25 11.5';
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn('size-4', !open && 'rtl:-scale-x-100')}>
      <path
        d={path}
        style={{ d: `path("${path}")` }}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="[transition:d_var(--spring-press)] motion-reduce:transition-none"
      />
    </svg>
  );
}

/** A tick box to look at. The row carries the state, so nothing inside it takes focus. */
function CheckMark({ state }: { state: CheckState }) {
  return (
    <span
      data-slot="tree-view-check"
      data-state={state}
      aria-hidden="true"
      className="grid size-4 shrink-0 place-items-center rounded-sm border border-input bg-card text-primary-foreground [transition:background-color_100ms,border-color_100ms] data-[state=mixed]:border-primary data-[state=mixed]:bg-primary data-[state=on]:border-primary data-[state=on]:bg-primary forced-colors:data-[state=mixed]:forced-color-adjust-none forced-colors:data-[state=mixed]:bg-[Highlight] forced-colors:data-[state=on]:forced-color-adjust-none forced-colors:data-[state=on]:bg-[Highlight] forced-colors:data-[state=on]:text-[HighlightText]"
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
        <path
          d={state === 'mixed' ? 'M4 8L8 8L12 8' : 'M3.5 8.5L6.5 11.5L12.5 5'}
          pathLength="1"
          strokeDasharray="1 2"
          className={cn('sn-draw', state === 'off' ? 'opacity-0 [stroke-dashoffset:1]' : '[stroke-dashoffset:0]')}
        />
      </svg>
    </span>
  );
}

export interface TreeViewProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The tree as data. Or write `TreeItem`s as children. */
  items?: TreeNode[];
  /** Ids of the open branches, when you own them. */
  expanded?: string[];
  /**
   * Ids of the branches that start open.
   * @default []
   */
  defaultExpanded?: string[];
  /** Called with the ids of the open branches. */
  onExpandedChange?: (expanded: string[]) => void;
  /**
   * `single` marks one row. `multiple` gives every row a tick box, and a branch
   * ticks everything under it.
   * @default 'none'
   */
  selectionMode?: TreeSelectionMode;
  /** Ids of the chosen or ticked rows, when you own them. */
  value?: string[];
  /**
   * Ids chosen or ticked to start with.
   * @default []
   */
  defaultValue?: string[];
  /** Called with the chosen or ticked ids. */
  onValueChange?: (value: string[]) => void;
  /** Called when someone opens a leaf, by click or Enter. With tick boxes a click only ticks. */
  onAction?: (node: TreeNode) => void;
  /** Fetches the children of a node with `hasChildren`, the first time it opens. */
  loadChildren?: (node: TreeNode) => Promise<TreeNode[]>;
  /** Lets people rename rows with F2 or a double click. Keep the new name in your data. */
  onRename?: (id: string, name: string) => void;
  /**
   * Lets people move rows by dragging, or cut with Ctrl X and paste with Ctrl V.
   * `moveNode` applies the move to your data.
   */
  onMove?: (move: TreeMove) => void;
  /**
   * Renders only the rows in view, for thousands of them. Give the tree a
   * height with `className`.
   * @default false
   */
  virtualized?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<TreeViewLabels>;
}

interface Drop {
  id: string;
  where: 'before' | 'after' | 'inside';
}

const OVERSCAN = 8;

/** Folders and files, or anything else that nests, with the full tree keyboard. */
function TreeView({
  items,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selectionMode = 'none',
  value: valueProp,
  defaultValue = [],
  onValueChange,
  onAction,
  loadChildren,
  onRename,
  onMove,
  virtualized = false,
  labels: own,
  className,
  children,
  onKeyDown,
  onScroll,
  onBlur,
  ref,
  ...props
}: TreeViewProps) {
  const id = useId();
  const labels = useLabels('tree-view', defaultLabels, own);
  const locale = useLocale();
  const nodes = useMemo(() => items ?? toNodes(children), [items, children]);
  const [expandedList, setExpanded] = useControllableState({ value: expandedProp, defaultValue: defaultExpanded, onChange: onExpandedChange });
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [loaded, setLoaded] = useState<Loaded>({});
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [cut, setCut] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);

  const expanded = useMemo(() => new Set(expandedList), [expandedList]);
  const chosen = useMemo(() => new Set(value), [value]);
  const rows = visibleRows(nodes, expanded, loaded, failed);
  const checks = selectionMode === 'multiple' ? checkStates(nodes, chosen, loaded) : undefined;

  const root = useRef<HTMLDivElement | null>(null);
  const hasFocus = useRef(false);
  const typed = useRef({ text: '', at: 0 });
  const tops = useRef<Map<string, number> | null>(null);
  const pending = useRef(new Set<string>());
  // A row that was moved takes focus once it is in its new place.
  const wanted = useRef<string | null>(null);

  // Where the keyboard is. A row that has gone hands over to the branch it was in.
  const has = (id: string | null | undefined): boolean => rows.some((row) => row.key === id);
  const [trail, setTrail] = useState<string[]>([]);
  const active =
    (has(focused) ? focused : undefined) ??
    trail.find(has) ??
    value.find(has) ??
    rows[0]?.key ??
    null;

  const rowElement = (id: string): HTMLElement | null =>
    root.current?.querySelector<HTMLElement>(`[data-tree-row="${CSS.escape(id)}"]:not([data-ghost])`) ?? null;

  /* Long trees: only the rows near the view are made. */
  const [view, setView] = useState({ top: 0, height: 0, row: 32 });
  useLayoutEffect(() => {
    const element = root.current;
    if (!virtualized || !element) return;
    const read = (): void => {
      const row = element.querySelector<HTMLElement>('[data-tree-row]')?.offsetHeight;
      setView((now) => ({ top: element.scrollTop, height: element.clientHeight, row: row || now.row }));
    };
    read();
    const size = new ResizeObserver(read);
    size.observe(element);
    return () => size.disconnect();
  }, [virtualized]);
  const first = virtualized ? Math.max(0, Math.floor(view.top / view.row) - OVERSCAN) : 0;
  const count = virtualized ? Math.ceil((view.height || 400) / view.row) + OVERSCAN * 2 : rows.length;
  const activeIndex = rows.findIndex((row) => row.key === active);
  const indexes = virtualized
    ? [...new Set([...rows.slice(first, first + count).map((_, i) => first + i), activeIndex])]
        .filter((index) => index >= 0)
        .sort((a, b) => a - b)
    : rows.map((_, index) => index);

  const focusRow = (id: string): void => {
    const element = root.current;
    const index = rows.findIndex((row) => row.key === id);
    if (virtualized && element && index >= 0) {
      const top = index * view.row;
      if (top < element.scrollTop) element.scrollTop = top;
      else if (top + view.row > element.scrollTop + element.clientHeight) element.scrollTop = top + view.row - element.clientHeight;
    }
    flushSync(() => setFocused(id));
    rowElement(id)?.focus();
  };

  useLayoutEffect(() => {
    const moved = wanted.current ? rowElement(wanted.current) : null;
    if (moved) {
      wanted.current = null;
      moved.focus();
    }
    // The focused row can vanish, when a branch closes or your data changes.
    if (hasFocus.current && active && (document.activeElement === document.body || !document.activeElement)) {
      rowElement(active)?.focus();
    }
  });

  /* Rows step aside when a branch is opened or closed with the pointer. */
  const signature = rows.map((row) => row.key).join('\n');
  const remember = (): void => {
    if (virtualized) return;
    tops.current = new Map(
      [...(root.current?.querySelectorAll<HTMLElement>(':scope > [data-tree-row]:not([data-ghost])') ?? [])].map((row) => [
        row.dataset.treeRow ?? '',
        row.offsetTop,
      ]),
    );
  };
  useLayoutEffect(() => {
    const before = tops.current;
    const element = root.current;
    tops.current = null;
    if (!before || !element) return;
    const selected = element.querySelector<HTMLElement>(':scope > [data-tree-row][aria-selected="true"]:not([data-ghost])');
    for (const row of element.querySelectorAll<HTMLElement>(':scope > [data-tree-row]:not([data-ghost])')) {
      const old = before.get(row.dataset.treeRow ?? '');
      // New rows wait for the ones below to get out of the way.
      if (old === undefined) motion(row, { opacity: [0, 1], translate: ['0 -4px', '0 0'] }, { duration: 140, delay: 70, fill: 'backwards' });
      else glideFrom(row, { y: old - row.offsetTop }, { spring: 'press' });
    }
    // The ink goes with the row it is on.
    const ink = element.querySelector<HTMLElement>(':scope > [data-slot="glider"]');
    const was = selected ? before.get(selected.dataset.treeRow ?? '') : undefined;
    if (ink && selected && was !== undefined) glideFrom(ink, { y: was - selected.offsetTop }, { spring: 'press' });
  }, [signature]);

  const load = (node: TreeNode): void => {
    if (!loadChildren || !node.hasChildren || childrenOf(node, loaded) || pending.current.has(node.id)) return;
    pending.current.add(node.id);
    setFailed((now) => new Set([...now].filter((id) => id !== node.id)));
    loadChildren(node).then(
      (found) => {
        pending.current.delete(node.id);
        remember();
        setLoaded((now) => ({ ...now, [node.id]: found }));
      },
      () => {
        pending.current.delete(node.id);
        setFailed((now) => new Set(now).add(node.id));
        announce(labels.failed, 'assertive');
      },
    );
  };

  // Branches that start open still have to be fetched.
  useEffect(() => {
    for (const row of rows) if (row.open && row.node.hasChildren && !failed.has(row.key)) load(row.node);
  });
  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const setOpen = (row: Row, open: boolean, byPointer: boolean): void => {
    if (!row.branch || row.open === open || row.node.disabled) return;
    if (byPointer) remember();
    if (open) {
      setExpanded([...expandedList, row.key]);
      load(row.node);
    } else {
      // Focus inside a closing branch comes back to it.
      if (row.node.id !== active) setTrail([row.key]);
      setExpanded(expandedList.filter((id) => id !== row.key));
    }
  };

  const choose = (row: Row): void => {
    if (row.node.disabled || row.status) return;
    if (selectionMode === 'single') setValue([row.key]);
    if (selectionMode === 'multiple') setValue(toggleCheck(nodes, chosen, loaded, row.key));
  };

  const activate = (row: Row, byPointer: boolean): void => {
    if (row.status === 'failed' && row.parent) return load(row.parent);
    if (row.node.disabled || row.status) return;
    choose(row);
    if (selectionMode !== 'multiple' || !byPointer) {
      if (row.branch) setOpen(row, !row.open, byPointer);
      else onAction?.(row.node);
    }
  };

  /* Moving: the place a row would go if dropped on another one. */
  const contains = (id: string, row: Row | undefined): boolean => {
    for (let at = row; at; at = rows.find((other) => other.node === at?.parent)) {
      if (at.key === id) return true;
      if (!at.parent) break;
    }
    return false;
  };

  const move = (id: string, target: Drop): void => {
    const from = rows.find((row) => row.key === id);
    const to = rows.find((row) => row.key === target.id);
    if (!from || !to || !onMove || contains(id, to)) return;
    const inside = target.where === 'inside';
    const parent = inside ? to.node : to.parent;
    const siblings = (parent ? (childrenOf(parent, loaded) ?? []) : nodes).filter((node) => node.id !== id);
    const at = siblings.findIndex((node) => node.id === to.key);
    const index = inside ? siblings.length : at + (target.where === 'after' ? 1 : 0);
    onMove({ id, parent: parent?.id ?? null, index });
    if (parent && !expanded.has(parent.id)) setExpanded([...expandedList, parent.id]);
    setFocused(id);
    wanted.current = id;
    const name = from.node.label;
    announce(
      parent?.label
        ? fillLabel(locale, labels.moved, { name, folder: parent.label })
        : fillLabel(locale, labels.movedToTop, { name }),
    );
  };

  /* Where a row should land for a pointer at this height. */
  const dropAt = (row: Row, fraction: number): Drop => {
    if (row.branch) return { id: row.key, where: fraction < 0.25 ? 'before' : fraction > 0.75 && !row.open ? 'after' : 'inside' };
    return { id: row.key, where: fraction < 0.5 ? 'before' : 'after' };
  };

  // The drag reads the newest rows, whatever has opened since it began.
  const latest = useRef({ rows, move, setOpen, contains, dropAt });
  useLayoutEffect(() => {
    latest.current = { rows, move, setOpen, contains, dropAt };
  });
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const press = (event: ReactPointerEvent<HTMLDivElement>, row: Row): void => {
    if (!onMove || event.button !== 0 || row.node.disabled || row.status || editing) return;
    const origin = { x: event.clientX, y: event.clientY };
    const { pointerId, pointerType } = event;
    let chip: HTMLElement | undefined;
    let target: Drop | null = null;
    let opening: { id: string; timer: number } | undefined;

    const begin = (): void => {
      setDragging(row.key);
      chip = document.createElement('div');
      chip.setAttribute('popover', 'manual');
      chip.setAttribute('aria-hidden', 'true');
      chip.className =
        'pointer-events-none fixed m-0 max-w-64 truncate rounded-lg border border-input bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-lg';
      chip.style.inset = 'auto';
      chip.textContent = row.node.label;
      root.current?.parentElement?.append(chip);
      chip.showPopover?.();
      motion(chip, { opacity: [0, 1], scale: ['0.92', '1'] }, { spring: 'pop' });
    };
    const timer = pointerType === 'touch' ? window.setTimeout(begin, 300) : undefined;
    const place = (x: number, y: number): void => {
      if (chip) Object.assign(chip.style, { left: `${x + 12}px`, top: `${y + 8}px` });
    };
    const onPointer = (next: globalThis.PointerEvent): void => {
      if (next.pointerId !== pointerId) return;
      const far = Math.hypot(next.clientX - origin.x, next.clientY - origin.y);
      if (!chip) {
        if (pointerType === 'touch') {
          if (far > 8) end(false);
          return;
        }
        if (far < 4) return;
        begin();
      }
      place(next.clientX, next.clientY);
      const element = document.elementFromPoint(next.clientX, next.clientY)?.closest<HTMLElement>('[data-tree-row]');
      const now = latest.current;
      const over = element && root.current?.contains(element) ? now.rows.find((r) => r.key === element.dataset.treeRow) : undefined;
      target = null;
      if (over && element && !over.status && !now.contains(row.key, over)) {
        const rect = element.getBoundingClientRect();
        target = now.dropAt(over, (next.clientY - rect.top) / rect.height);
      }
      setDrop((current) => (current?.id === target?.id && current?.where === target?.where ? current : target));
      // Resting on a closed branch opens it.
      const wanted = target?.where === 'inside' && over && !over.open ? over.key : undefined;
      if (opening?.id !== wanted) {
        clearTimeout(opening?.timer);
        opening = wanted
          ? { id: wanted, timer: window.setTimeout(() => latest.current.setOpen(over as Row, true, true), 600) }
          : undefined;
      }
      // Near the top or bottom the tree scrolls.
      const box = root.current?.getBoundingClientRect();
      if (box && next.clientY < box.top + 24) root.current?.scrollBy(0, -8);
      if (box && next.clientY > box.bottom - 24) root.current?.scrollBy(0, 8);
    };
    const end = (commit: boolean): void => {
      clearTimeout(timer);
      clearTimeout(opening?.timer);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onEscape, true);
      window.removeEventListener('touchmove', onTouch);
      stop.current = null;
      if (!chip) return;
      chip.remove();
      setDragging(null);
      setDrop(null);
      const swallow = (click: Event): void => click.stopPropagation();
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
      if (commit && target) latest.current.move(row.key, target);
    };
    const onUp = (next: globalThis.PointerEvent): void => {
      if (next.pointerId === pointerId) end(next.type === 'pointerup');
    };
    const onEscape = (key: globalThis.KeyboardEvent): void => {
      if (key.key !== 'Escape' || !chip) return;
      key.preventDefault();
      key.stopPropagation();
      end(false);
    };
    const onTouch = (touch: TouchEvent): void => {
      if (chip && touch.cancelable) touch.preventDefault();
    };
    stop.current = () => end(false);
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onEscape, true);
    window.addEventListener('touchmove', onTouch, { passive: false });
  };

  const finishRename = (row: Row, name: string | null): void => {
    const next = name?.trim();
    if (next && next !== row.node.label) onRename?.(row.key, next);
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented || editing || isComposing(event)) return;
    const index = rows.findIndex((row) => row.key === (event.target as HTMLElement).dataset.treeRow);
    const row = rows[index];
    if (!row) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const open = rtl ? 'ArrowLeft' : 'ArrowRight';
    const close = rtl ? 'ArrowRight' : 'ArrowLeft';
    const command = event.ctrlKey || event.metaKey;
    const go = (to: Row | undefined): void => {
      if (to) focusRow(to.key);
    };

    if (command && event.key.toLowerCase() === 'x' && onMove && !row.node.disabled && !row.status) {
      setCut(row.key);
      announce(fillLabel(locale, labels.cut, { name: row.node.label, key: isApplePlatform() ? 'Command' : 'Control' }));
    } else if (command && event.key.toLowerCase() === 'v' && cut && !row.status) {
      move(cut, { id: row.key, where: row.branch ? 'inside' : 'after' });
      setCut(null);
    } else if (command && event.key.toLowerCase() === 'a' && selectionMode === 'multiple') {
      // Row by row from the top, so that disabled rows stay as they are.
      const top = nodes.filter((node) => !node.disabled || childrenOf(node, loaded)?.length);
      const all = top.every((node) => checks?.get(node.id) === 'on');
      let next = value;
      for (const node of top) {
        const on = checkStates(nodes, new Set(next), loaded).get(node.id) === 'on';
        if (on === all) next = toggleCheck(nodes, new Set(next), loaded, node.id);
      }
      setValue(next);
    } else if (command || event.altKey) return;
    else if (event.key === 'ArrowDown') go(rows[index + 1]);
    else if (event.key === 'ArrowUp') go(rows[index - 1]);
    else if (event.key === 'Home') go(rows[0]);
    else if (event.key === 'End') go(rows.at(-1));
    else if (event.key === open) {
      if (row.branch && !row.open) setOpen(row, true, false);
      else if (row.open) go(rows[index + 1]);
    } else if (event.key === close) {
      if (row.open) setOpen(row, false, false);
      else go(rows.find((other) => other.node === row.parent));
    } else if (event.key === 'Enter') activate(row, false);
    else if (event.key === ' ') {
      if (selectionMode === 'none') activate(row, false);
      else choose(row);
    } else if (event.key === 'F2' && onRename && !row.node.disabled && !row.status) setEditing(row.key);
    else if (event.key === 'Escape' && cut) {
      event.stopPropagation();
      setCut(null);
      announce(labels.cancelled);
    } else if (event.key === '*') {
      const siblings = rows.filter((other) => other.parent === row.parent && other.branch && !other.node.disabled);
      setExpanded([...new Set([...expandedList, ...siblings.map((other) => other.key)])]);
      siblings.forEach((other) => load(other.node));
    } else if (event.key.length === 1) {
      // Typing goes to the next row that begins that way.
      const now = event.timeStamp;
      const text = (now - typed.current.at > 500 ? '' : typed.current.text) + event.key;
      typed.current = { text, at: now };
      const same = [...text].every((letter) => letter === text[0]);
      const find = same ? (text[0] ?? '') : text;
      const compare = collator(locale, { sensitivity: 'base', usage: 'search' });
      const order = [...rows.slice(index + (same ? 1 : 0)), ...rows.slice(0, index + (same ? 1 : 0))];
      go(order.find((other) => !other.status && compare.compare(other.node.label.slice(0, find.length), find) === 0));
    } else return;
    event.preventDefault();
  };

  const renderRow = (row: Row) => {
    const { node, status } = row;
    const indent = { paddingInlineStart: `calc(${row.level - 1} * var(--spacing) * 5 + var(--spacing) * 1.5)` };
    const check = checks?.get(node.id);
    const dropWhere = drop?.id === row.key ? drop.where : undefined;
    const icon = row.open && node.expandedIcon ? node.expandedIcon : node.icon;
    // The row is named by its label alone, so what is at its end is read after it.
    const metaId = node.meta ? `${id}-${row.key.replace(/\s/g, '_')}` : undefined;
    return (
      <div
        key={row.key}
        role="treeitem"
        data-slot="tree-view-item"
        data-tree-row={row.key}
        aria-level={row.level}
        aria-posinset={row.position}
        aria-setsize={row.size}
        aria-expanded={row.branch ? row.open : undefined}
        aria-selected={selectionMode === 'single' && !status ? chosen.has(row.key) : undefined}
        aria-checked={check && !status ? (check === 'mixed' ? 'mixed' : check === 'on') : undefined}
        aria-disabled={node.disabled || (status && status !== 'failed') || undefined}
        aria-label={status ? labels[status] : node.label}
        aria-describedby={metaId}
        tabIndex={row.key === active ? 0 : -1}
        data-drop={dropWhere}
        data-dragging={dragging === row.key ? '' : undefined}
        data-cut={cut === row.key ? '' : undefined}
        style={indent}
        onFocus={() => {
          hasFocus.current = true;
          setFocused(row.key);
          setTrail([row.parent?.id ?? row.key]);
        }}
        onPointerDown={(event) => press(event, row)}
        onClick={(event) => {
          if (editing === row.key) return;
          event.currentTarget.focus();
          if ((event.target as Element).closest('[data-slot="tree-view-chevron"]')) setOpen(row, !row.open, true);
          else activate(row, true);
        }}
        onDoubleClick={(event) => {
          if ((event.target as Element).closest('[data-slot="tree-view-label"]') && onRename && !node.disabled && !row.branch && !status) {
            setEditing(row.key);
          }
        }}
        className={cn(
          'sn-focus-inset relative flex h-8 min-w-0 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-transparent pe-2 text-sm select-none [-webkit-touch-callout:none] pointer-coarse:h-11',
          'hover:bg-accent hover:text-accent-foreground aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:hover:bg-transparent',
          // Before hydration the chosen row draws its own ink.
          '[:where(:not([data-gliding]))>&]:aria-selected:bg-foreground [:where(:not([data-gliding]))>&]:aria-selected:text-background',
          virtualized && 'aria-selected:bg-foreground! aria-selected:text-background!',
          'aria-selected:font-medium forced-colors:border-[Canvas] forced-colors:aria-selected:sn-loose',
          'data-cut:border-dashed data-cut:border-input forced-colors:data-cut:border-[CanvasText] data-dragging:bg-muted data-dragging:text-muted-foreground',
          'data-[drop=inside]:bg-primary data-[drop=inside]:text-primary-foreground forced-colors:data-[drop=inside]:border-[Highlight]',
          'data-[drop=after]:after:absolute data-[drop=after]:after:inset-x-1 data-[drop=after]:after:-bottom-px data-[drop=after]:after:h-0.5 data-[drop=after]:after:bg-primary',
          'data-[drop=before]:after:absolute data-[drop=before]:after:inset-x-1 data-[drop=before]:after:-top-px data-[drop=before]:after:h-0.5 data-[drop=before]:after:bg-primary',
        )}
      >
        <span
          data-slot={row.branch ? 'tree-view-chevron' : undefined}
          aria-hidden="true"
          className="grid size-5 shrink-0 place-items-center pointer-coarse:size-7"
        >
          {row.branch ? <Chevron open={row.open} /> : null}
          {status === 'loading' ? <Spinner label="" /> : null}
        </span>
        {check && !status ? <CheckMark state={check} /> : null}
        {icon ? (
          <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
            {node.expandedIcon ? (
              <Swap value={row.open} effect="pop">
                {icon}
              </Swap>
            ) : (
              icon
            )}
          </span>
        ) : null}
        {editing === row.key ? (
          <input
            data-slot="tree-view-input"
            aria-label={fillLabel(locale, labels.rename, { name: node.label })}
            defaultValue={node.label}
            ref={(input) => {
              if (!input || document.activeElement === input) return;
              input.focus();
              // The name is selected without what comes after the last dot.
              const dot = input.value.lastIndexOf('.');
              input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
            }}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (isComposing(event) || (event.key !== 'Enter' && event.key !== 'Escape')) return;
              event.preventDefault();
              finishRename(row, event.key === 'Enter' ? event.currentTarget.value : null);
              flushSync(() => setEditing(null));
              focusRow(row.key);
            }}
            onBlur={(event) => {
              finishRename(row, event.currentTarget.value);
              setEditing(null);
            }}
            className="h-6 min-w-0 flex-1 rounded-sm border border-input bg-card px-1 text-sm font-normal text-card-foreground outline-2 outline-ring"
          />
        ) : (
          <span data-slot="tree-view-label" className={cn('min-w-0 truncate', status && 'text-muted-foreground')}>
            {status ? labels[status] : node.label}
          </span>
        )}
        {node.meta ? (
          <span id={metaId} className="ms-auto shrink-0 ps-2 text-xs font-normal opacity-100">
            {node.meta}
          </span>
        ) : null}
      </div>
    );
  };

  const bothRefs = useMemo(() => mergeRefs(root, ref), [ref]);
  return (
    <div
      ref={bothRefs}
      role="tree"
      data-slot="tree-view"
      aria-multiselectable={selectionMode === 'multiple' || undefined}
      onKeyDown={keys}
      onBlur={(event) => {
        onBlur?.(event);
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) hasFocus.current = false;
      }}
      onScroll={(event) => {
        onScroll?.(event);
        const { scrollTop, clientHeight } = event.currentTarget;
        if (virtualized) setView((now) => ({ ...now, top: scrollTop, height: clientHeight }));
      }}
      className={cn('relative isolate flex min-w-0 flex-col', virtualized && 'h-80 overflow-y-auto', className)}
      {...props}
    >
      {virtualized ? (
        <>
          {indexes.map((index, at) => {
            // Room for the rows that are not made, before each one that is.
            const gap = (index - (at ? (indexes[at - 1] as number) + 1 : 0)) * view.row;
            const row = rows[index] as Row;
            return [gap > 0 ? <div key={`${row.key}:gap`} role="none" className="shrink-0" style={{ height: gap }} /> : null, renderRow(row)];
          })}
          <div role="none" className="shrink-0" style={{ height: (rows.length - 1 - (indexes.at(-1) ?? -1)) * view.row }} />
        </>
      ) : (
        rows.map(renderRow)
      )}
      {selectionMode === 'single' && !virtualized ? (
        // A new set of rows gets a new piece, so that it never slides through rows that only moved.
        <Glider key={signature} match='[data-tree-row][aria-selected="true"]' invert className="rounded-md transition-none" />
      ) : null}
    </div>
  );
}

export { TreeItem, TreeView };
export { moveNode, renameNode } from './tree.ts';
export type { TreeMove, TreeNode } from './tree.ts';
