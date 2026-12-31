'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { prefersReducedMotion, spring } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { title: 'On this page' };

export interface TocHeading {
  /** The `id` of the heading on the page. */
  id: string;
  title: ReactNode;
  /**
   * 2 for an `h2`, 3 for an `h3` and so on. Deeper ones are indented.
   * @default 2
   */
  level?: number;
}

interface Node {
  heading: TocHeading;
  index: number;
  children: Node[];
}

/** A flat list of levels as the nested lists a screen reader can walk. */
function nest(headings: readonly TocHeading[]): Node[] {
  const roots: Node[] = [];
  const open: Node[] = [];
  headings.forEach((heading, index) => {
    const node: Node = { heading, index, children: [] };
    while (open.length && (open.at(-1)?.heading.level ?? 2) >= (heading.level ?? 2)) open.pop();
    (open.at(-1)?.children ?? roots).push(node);
    open.push(node);
  });
  return roots;
}

function scrollerOf(element: Element): HTMLElement | null {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (node !== document.documentElement && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

/** First and last section with any part of it on screen. */
type Range = readonly [number, number];

function onScreen(headings: readonly (HTMLElement | null)[], scroller: HTMLElement | null): Range | null {
  // One that is not on the page keeps its place in the list, so the others keep their numbers.
  const found = headings.flatMap((element, index) => (element ? [{ element, index }] : []));
  if (!found.length) return null;
  const box = scroller?.getBoundingClientRect();
  const padding = Number.parseFloat(getComputedStyle(scroller ?? document.documentElement).scrollPaddingTop) || 0;
  const top = (box?.top ?? 0) + padding;
  const bottom = box?.bottom ?? window.innerHeight;
  const starts = found.map(({ element }) => element.getBoundingClientRect().top);
  let first = -1;
  let last = -1;
  found.forEach(({ index }, at) => {
    const start = starts[at] ?? Infinity;
    const end = starts[at + 1] ?? Infinity;
    // A sliver of a section is not yet something you are reading.
    if (start < bottom - 24 && end > top + 24) {
      if (first < 0) first = index;
      last = index;
    }
  });
  // Above the first heading, the first section is what comes next.
  const next = found[0]?.index ?? 0;
  return first < 0 ? [next, next] : [first, last];
}

export interface TableOfContentsProps extends Omit<ComponentProps<'nav'>, 'children' | 'title'> {
  /** The headings of the page, in the order they appear. */
  headings: TocHeading[];
  /**
   * The line above the list, which also names the landmark.
   * @default 'On this page'
   */
  title?: ReactNode;
}

/**
 * Links to the headings of a page, with a mark that covers everything you can
 * see right now and stretches as you read.
 */
function TableOfContents({ headings, title, className, ...props }: TableOfContentsProps) {
  const labels = useLabels('table-of-contents', defaultLabels);
  const titleId = useId();
  const list = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  /** The section a click is on its way to. */
  const heading = useRef<number | null>(null);
  const read = useRef(() => {});
  const [range, setRange] = useState<Range | null>(null);
  const ids = headings.map(({ id }) => id).join(' ');
  /** Goes up when a heading that was missing turns up, so it is measured too. */
  const [appeared, setAppeared] = useState(0);

  // Content that loads later brings its headings with it, under the same ids.
  useEffect(() => {
    let missing = ids.split(' ').filter((id) => id && !document.getElementById(id));
    if (!missing.length) return;
    const found = new MutationObserver(() => {
      const left = missing.filter((id) => !document.getElementById(id));
      if (left.length === missing.length) return;
      missing = left;
      setAppeared((count) => count + 1);
    });
    found.observe(document.body, { childList: true, subtree: true });
    return () => found.disconnect();
  }, [ids]);

  useLayoutEffect(() => {
    const own = list.current;
    const targets = ids.split(' ').map((id) => document.getElementById(id));
    const first = targets.find((element) => element !== null);
    if (!own || !first) return;
    const scroller = scrollerOf(first);
    const source: HTMLElement | Window = scroller ?? window;
    let frame = 0;
    let rest: ReturnType<typeof setTimeout> | undefined;

    const update = (): void => {
      const next = onScreen(targets, scroller);
      setRange((current) => (current && next && current[0] === next[0] && current[1] === next[1] ? current : next));
    };
    // While a jump is under way the mark is already where it is going.
    const arrive = (): void => {
      clearTimeout(rest);
      rest = setTimeout(() => {
        heading.current = null;
        update();
      }, 140);
    };
    const scroll = (): void => {
      if (heading.current !== null) return arrive();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    read.current = arrive;
    update();
    source.addEventListener('scroll', scroll, { passive: true });
    const size = new ResizeObserver(scroll);
    size.observe(scroller ?? document.body);
    return () => {
      source.removeEventListener('scroll', scroll);
      size.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(rest);
    };
  }, [ids, appeared]);

  useLayoutEffect(() => {
    const own = list.current;
    const piece = mark.current;
    if (!own || !piece) return;
    const place = (): void => {
      const links = own.querySelectorAll<HTMLElement>('[data-slot="table-of-contents-link"]');
      const from = range && links[range[0]];
      const to = range && links[range[1]];
      if (!from || !to) return;
      const top = from.offsetTop + 2;
      const bottom = own.offsetHeight - to.offsetTop - to.offsetHeight + 2;
      const known = piece.hasAttribute('data-on');
      if (known && !prefersReducedMotion()) {
        // The end in front gets there first and the one behind catches up.
        const down = top > Number.parseFloat(piece.style.top);
        const lead = spring({ bounce: 0.1, duration: 240 });
        const trail = spring({ bounce: 0.1, duration: 420 });
        const [start, end] = down ? [trail, lead] : [lead, trail];
        piece.style.transition = `top ${start.duration}ms ${start.easing}, bottom ${end.duration}ms ${end.easing}`;
      }
      piece.style.top = `${top}px`;
      piece.style.bottom = `${bottom}px`;
      piece.setAttribute('data-on', '');
    };
    place();
    // A new width wraps lines differently. That is not reading, so it does not slide.
    let width = own.offsetWidth;
    const size = new ResizeObserver(() => {
      if (own.offsetWidth === width) return;
      width = own.offsetWidth;
      piece.style.transition = 'none';
      place();
    });
    size.observe(own);
    return () => size.disconnect();
  }, [range, ids]);

  const jump = (event: MouseEvent<HTMLAnchorElement>, index: number, id: string): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    heading.current = index;
    setRange([index, index]);
    // Reading and the Tab key carry on from the heading, as after any anchor.
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    history.pushState(history.state, '', `#${id}`);
    read.current();
  };

  const render = (nodes: Node[], depth: number): ReactNode => (
    <ol>
      {nodes.map(({ heading: { id, title: text }, index, children }) => {
        const visible = range !== null && index >= range[0] && index <= range[1];
        return (
          <li key={id}>
            <a
              href={`#${id}`}
              data-slot="table-of-contents-link"
              data-visible={visible || undefined}
              aria-current={range?.[0] === index ? 'location' : undefined}
              onClick={(event) => jump(event, index, id)}
              style={{ paddingInlineStart: `calc(var(--spacing) * ${4 + depth * 3})` }}
              className={cn(
                'sn-focus-inset flex min-h-8 items-center rounded-md py-1.5 pe-2 leading-5 wrap-anywhere text-muted-foreground no-underline transition-colors duration-200 hover:text-foreground data-visible:text-foreground pointer-coarse:min-h-11',
                // Each line has its own short piece of the track, cut from the next.
                'relative before:absolute before:inset-y-0.5 before:inset-s-0.5 before:w-0.5 before:rounded-full before:bg-border',
                'forced-colors:data-visible:underline',
              )}
            >
              {text}
            </a>
            {children.length ? render(children, depth + 1) : null}
          </li>
        );
      })}
    </ol>
  );

  return (
    <nav data-slot="table-of-contents" aria-labelledby={titleId} className={cn('text-sm', className)} {...props}>
      <p id={titleId} data-slot="table-of-contents-title" className="pb-2 font-medium">
        {title ?? labels.title}
      </p>
      <div ref={list} className="relative">
        {render(nest(headings), 0)}
        <span
          ref={mark}
          aria-hidden="true"
          data-slot="table-of-contents-mark"
          className="pointer-events-none absolute inset-s-px w-1 rounded-full bg-foreground opacity-0 transition-none data-on:opacity-100 forced-colors:bg-[Highlight]"
        />
      </div>
    </nav>
  );
}

export { TableOfContents };
