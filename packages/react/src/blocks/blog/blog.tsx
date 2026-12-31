'use client';

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { MountainIcon } from 'lucide-react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { Item, ItemContent, ItemGroup } from '@snitt-ui/react/item';
import { Link } from '@snitt-ui/react/link';
import { SearchField } from '@snitt-ui/react/search-field';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { motion } from '@snitt-ui/react/lib/motion';
import { Article, Byline } from './article.tsx';
import { POSTS, type Post } from './posts.ts';
import { Subscribe } from './subscribe.tsx';

const TOPICS = ['All', 'Care', 'Repairs', 'Trail'];

const matching = (topic: string, query: string): Post[] => {
  const needle = query.trim().toLocaleLowerCase('en');
  return POSTS.filter(
    (post) =>
      (topic === 'All' || post.topic === topic) &&
      `${post.title} ${post.excerpt} ${post.author.name}`.toLocaleLowerCase('en').includes(needle),
  );
};

interface Spot {
  box: DOMRect;
  size: number;
}

const spotOf = (element: Element): Spot => ({
  box: element.getBoundingClientRect(),
  size: Number.parseFloat(getComputedStyle(element).fontSize),
});

const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));

/** Carries a title from where it was in the list to where it is now, or back. */
function carry(title: HTMLElement, from: Spot, opening: boolean): void {
  const to = spotOf(title);
  const rtl = getComputedStyle(title).direction === 'rtl';
  const x = rtl ? from.box.right - to.box.right : from.box.left - to.box.left;
  const y = from.box.top - to.box.top;
  const size = from.size / to.size;
  // On the way back the title only hints at where it came from. The whole way would cross the other rows.
  const [dx, dy, scale] = opening ? [x, y, size] : [clamp(x, 24), clamp(y, 32), Math.min(size, 1.25)];
  title.style.transformOrigin = rtl ? 'top right' : 'top left';
  motion(
    title,
    { translate: [`${dx}px ${dy}px`, '0px 0px'], scale: [String(scale), '1'] },
    // The way back is quicker: the choice is already made.
    { spring: opening ? 'move' : { bounce: 0, duration: 260 } },
  );
}

/** One row per note. The first one is given more room. */
function Notes({ posts, label, lead, onOpen }: { posts: Post[]; label: string; lead?: boolean; onOpen: (post: Post, event: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <ItemGroup aria-label={label}>
      {posts.map((post, index) => {
        const first = lead && index === 0;
        return (
          <Item key={post.id} render={<a href={`#${post.id}`} onClick={(event) => onOpen(post, event)} />} className={first ? 'px-5 py-6 sm:px-8 sm:py-8' : 'px-5 py-5 sm:px-8'}>
            <ItemContent className="gap-2">
              <h2
                data-title={post.id}
                className={
                  first
                    ? 'relative text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl sm:leading-tight'
                    : 'relative text-lg leading-snug font-semibold tracking-tight text-balance'
                }
              >
                {post.title}
              </h2>
              <p className={first ? 'text-base leading-7 text-pretty text-muted-foreground' : 'line-clamp-2 text-pretty text-muted-foreground'}>{post.excerpt}</p>
              <span className={first ? 'mt-3 flex items-center gap-3' : 'mt-1'}>
                {first ? <Avatar name={post.author.name} size="sm" aria-hidden="true" /> : null}
                <Byline post={post} />
              </span>
            </ItemContent>
          </Item>
        );
      })}
    </ItemGroup>
  );
}

export default function Blog() {
  const [open, setOpen] = useState<string | null>(null);
  const [topic, setTopic] = useState('All');
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  /** What the next render has to carry on from. */
  const move = useRef<{ from: Spot; title: string } | null>(null);
  const scrolled = useRef(0);

  const post = POSTS.find((item) => item.id === open);
  const posts = matching(topic, query);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const filter = (nextTopic: string, nextQuery: string): void => {
    setTopic(nextTopic);
    setQuery(nextQuery);
    const count = matching(nextTopic, nextQuery).length;
    announce(count === 1 ? '1 note' : `${count} notes`);
  };

  // In your app these two views are two routes. Here they share a component.
  const read = (next: Post, event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const title = event.currentTarget.querySelector('[data-title]');
    if (open === null) scrolled.current = window.scrollY;
    move.current = title ? { from: spotOf(title), title: next.id } : null;
    setOpen(next.id);
  };

  const back = (): void => {
    const title = root.current?.querySelector('h1');
    if (title && open) move.current = { from: spotOf(title), title: open };
    setOpen(null);
  };

  useLayoutEffect(() => {
    const step = move.current;
    const page = root.current;
    if (!step || !page) return;
    move.current = null;
    window.scrollTo({ top: open ? 0 : scrolled.current, behavior: 'instant' });
    const title = page.querySelector<HTMLElement>(open ? 'h1' : `[data-title="${step.title}"]`);
    if (!title) return;
    // Focus goes to what was chosen, or back to the row it was chosen from.
    (open ? title : title.closest('a'))?.focus({ preventScroll: true });
    carry(title, step.from, open !== null);
    // The rest follows once the title is past it, so the two never read on top of each other.
    const rest = { duration: 200, delay: open ? 170 : 60, fill: 'backwards' } as const;
    for (const part of page.querySelectorAll('[data-fade]')) motion(part, { opacity: [0, 1] }, rest);
  }, [open]);

  const subscribe = <Subscribe email={email} done={subscribed} onEmailChange={(next) => { setEmail(next); setSubscribed(null); }} onDone={setSubscribed} />;

  return (
    <div ref={root} className="min-h-dvh bg-background text-foreground">
      {post ? (
        <Article key={post.id} post={post} onBack={back}>
          {subscribe}
          <section aria-labelledby="more-title">
            <h2 id="more-title" className="mb-3 text-xl font-semibold tracking-tight">
              Keep reading
            </h2>
            <Notes posts={POSTS.filter((item) => item.id !== post.id).slice(0, 2)} label="More notes" onOpen={read} />
          </section>
        </Article>
      ) : (
        <>
          <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <span className="flex items-center gap-2 font-semibold">
              <MountainIcon aria-hidden="true" className="size-5" />
              Nordlund & Co
            </span>
            <Link href="#shop" variant="standalone" className="text-sm">
              Go to the shop
            </Link>
          </header>
          <main className="mx-auto w-full max-w-3xl px-4 pb-16 sm:px-6">
            <div data-fade className="pt-8 pb-10 sm:pt-16 sm:pb-12">
              <h1 className="text-5xl leading-none font-semibold tracking-tighter sm:text-7xl">Field notes</h1>
              <p className="mt-4 max-w-md text-lg leading-8 text-pretty text-muted-foreground">
                How we look after outdoor clothes, written by the people who sell and mend them.
              </p>
            </div>
            <search data-fade className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl aria-label="Topic" value={topic} onValueChange={(next) => filter(next, query)} className="max-sm:w-full">
                {TOPICS.map((name) => (
                  <SegmentedControlItem key={name} value={name}>
                    {name}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              <SearchField aria-label="Search the notes" placeholder="Search" value={query} onValueChange={(next) => filter(topic, next)} className="w-full sm:w-56" />
            </search>
            {posts.length ? (
              <Notes posts={posts} label="Notes" lead onOpen={read} />
            ) : (
              <Empty className="max-w-none rounded-xl bg-card py-12">
                <EmptyMedia>
                  <EmptyArt name="search" />
                </EmptyMedia>
                <EmptyTitle>No notes found</EmptyTitle>
                <EmptyDescription>Try another word, such as wool or boots.</EmptyDescription>
                <EmptyActions>
                  <Button variant="outline" onClick={() => filter('All', '')}>
                    Show all notes
                  </Button>
                </EmptyActions>
              </Empty>
            )}
            <div data-fade className="mt-12">
              {subscribe}
            </div>
          </main>
        </>
      )}
    </div>
  );
}
