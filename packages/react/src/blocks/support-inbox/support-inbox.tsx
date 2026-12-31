'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftIcon, CheckIcon, PanelRightIcon, RotateCcwIcon } from 'lucide-react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Conversation, ConversationContent, ConversationScrollButton } from '@snitt-ui/react/conversation';
import { Drawer, DrawerBody, DrawerContent, DrawerTitle } from '@snitt-ui/react/drawer';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { Glider } from '@snitt-ui/react/glider';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import { announce } from '@snitt-ui/react/lib/announce';
import { motion } from '@snitt-ui/react/lib/motion';
import { Message, MessageContent } from '@snitt-ui/react/message';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup, usePanelRef } from '@snitt-ui/react/resizable';
import { SearchField } from '@snitt-ui/react/search-field';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { Customer, type LabelState } from './customer.tsx';
import { tickets as start, type Line, type Ticket } from './data.ts';
import { Reply, type ReplyState } from './reply.tsx';

type View = 'open' | 'mine' | 'done';

const inView = (ticket: Ticket, view: View): boolean =>
  view === 'done' ? ticket.done : !ticket.done && (view === 'open' || ticket.mine);

const startingReply = (ticket: Ticket): ReplyState =>
  ticket.draft && !ticket.done ? { mode: 'suggested', text: '', draft: ticket.draft } : { mode: 'own', text: '' };

/** The reply lifts out of the box and lands in the thread as your message. */
function fly(pane: HTMLElement, from: DOMRect): void {
  const all = pane.querySelectorAll<HTMLElement>('[data-slot=message][data-role=user] [data-slot=message-content]');
  const bubble = all[all.length - 1];
  if (!bubble) return;
  const to = bubble.getBoundingClientRect();
  const frame = pane.getBoundingClientRect();
  // Outside its message the copy would take the pane's type and wrap elsewhere.
  const { font, color } = getComputedStyle(bubble);
  const copy = bubble.cloneNode(true) as HTMLElement;
  copy.setAttribute('aria-hidden', 'true');
  copy.removeAttribute('data-slot');
  Object.assign(copy.style, {
    font,
    color,
    position: 'absolute',
    boxSizing: 'border-box',
    zIndex: '10',
    margin: '0',
    maxWidth: 'none',
    top: `${to.top - frame.top}px`,
    left: `${to.left - frame.left}px`,
    width: `${to.width}px`,
    pointerEvents: 'none',
  });
  const flight = motion(copy, { translate: [`${from.left - to.left}px ${from.top - to.top}px`, '0px 0px'] }, { spring: 'settle' });
  // With less motion there is no flight, and the message is simply there.
  if (!flight) return;
  pane.append(copy);
  const hidden = bubble.animate({ opacity: [0, 0] }, { duration: 10_000 });
  const land = (): void => {
    copy.remove();
    hidden.cancel();
  };
  flight.finished.then(land, land);
}

export default function SupportInbox() {
  const wide = useMediaQuery('(min-width: 1080px)', true);
  const split = useMediaQuery('(min-width: 720px)', true);

  const [tickets, setTickets] = useState(start);
  const [view, setView] = useState<View>('open');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(start[0]!.id);
  const [reading, setReading] = useState(false);
  const [replies, setReplies] = useState<Record<string, ReplyState>>({});
  const [labels, setLabels] = useState<Record<string, LabelState>>({});
  const [customerShown, setCustomerShown] = useState(true);
  const [sheet, setSheet] = useState(false);

  const customerPanel = usePanelRef();
  const queueMotion = useListMotion<HTMLDivElement>();
  const thread = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const moveFocus = useRef<'thread' | 'queue' | null>(null);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const later = (run: () => void, ms: number): void => {
    timers.current.add(window.setTimeout(run, ms));
  };

  // On a phone one pane replaces the other, so focus has to go along.
  useEffect(() => {
    const wanted = moveFocus.current;
    moveFocus.current = null;
    if (wanted === 'thread') heading.current?.focus();
    if (wanted === 'queue') (list.current?.querySelector<HTMLElement>('[aria-current]') ?? list.current)?.focus();
  }, [reading]);

  const ticket = tickets.find((item) => item.id === openId)!;
  const reply = replies[openId] ?? startingReply(ticket);
  const needle = query.trim().toLowerCase();
  const matching = (next: View, text: string): Ticket[] =>
    tickets.filter((item) => inView(item, next) && `${item.name} ${item.subject} ${item.order.id}`.toLowerCase().includes(text));
  const shown = matching(view, needle);
  const count = (next: View): number => tickets.filter((item) => inView(item, next)).length;

  const filter = (next: View, text: string): void => {
    setView(next);
    setQuery(text);
    const found = matching(next, text.trim().toLowerCase()).length;
    announce(`${found} ${found === 1 ? 'conversation' : 'conversations'}`);
  };

  const open = (id: string): void => {
    setOpenId(id);
    if (!split) {
      moveFocus.current = 'thread';
      setReading(true);
    }
  };

  const change = (id: string, edit: (ticket: Ticket) => Ticket): void =>
    setTickets((all) => all.map((item) => (item.id === id ? edit(item) : item)));
  const setReply = (id: string, next: ReplyState): void => setReplies((all) => ({ ...all, [id]: next }));

  const send = (text: string): void => {
    const id = ticket.id;
    const from = words.current?.getBoundingClientRect();
    const line: Line = { from: 'team', text, time: '09:24' };
    change(id, (item) => ({ ...item, lines: [...item.lines, line], waiting: 'Replied', urgent: undefined, draft: undefined }));
    setReply(id, { mode: 'own', text: '' });
    announce(`Reply sent to ${ticket.name}`);
    // After the thread has made room, and before anything is painted.
    if (from) requestAnimationFrame(() => thread.current && fly(thread.current, from));
  };

  const askDraft = (): void => {
    const id = ticket.id;
    const draft = ticket.onRequest;
    setReply(id, { ...reply, mode: 'writing' });
    later(() => {
      setReply(id, { mode: 'suggested', text: '', draft });
      announce('A suggested reply is ready');
    }, 1100);
  };

  const resolve = (): void => {
    const id = ticket.id;
    if (ticket.done) {
      change(id, (item) => ({ ...item, done: false }));
      announce('Conversation reopened');
      return;
    }
    const at = shown.findIndex((item) => item.id === id);
    const next = shown[at + 1] ?? shown[at - 1];
    change(id, (item) => ({ ...item, done: true }));
    if (next && view !== 'done') setOpenId(next.id);
    toast.success('Marked done', {
      description: ticket.name,
      action: {
        label: 'Undo',
        onClick: () => {
          change(id, (item) => ({ ...item, done: false }));
          setOpenId(id);
        },
      },
    });
  };

  const sendLabel = (): void => {
    const id = ticket.id;
    setLabels((all) => ({ ...all, [id]: 'sending' }));
    later(() => {
      setLabels((all) => ({ ...all, [id]: 'sent' }));
      announce(`Return label sent to ${ticket.name}`);
    }, 1000);
  };

  const toggleCustomer = (): void => {
    if (!wide) {
      setSheet(true);
      return;
    }
    const panel = customerPanel.current;
    if (panel?.isCollapsed()) panel.expand();
    else panel?.collapse();
  };

  const queue = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="grid gap-3 p-3 pb-1">
        <div className="flex items-baseline justify-between gap-3 px-2 pt-1">
          <h1 className="text-lg font-semibold tracking-tight">Support</h1>
          <p className="text-xs text-muted-foreground">
            <NumberTicker value={count('open')} /> waiting
          </p>
        </div>
        <SegmentedControl size="sm" aria-label="Which conversations" value={view} onValueChange={(next) => filter(next as View, query)} className="w-full *:flex-1">
          <SegmentedControlItem value="open">Open</SegmentedControlItem>
          <SegmentedControlItem value="mine">Mine</SegmentedControlItem>
          <SegmentedControlItem value="done">Done</SegmentedControlItem>
        </SegmentedControl>
        <SearchField aria-label="Search conversations" placeholder="Name, subject or order" value={query} onValueChange={(text) => filter(view, text)} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 pt-2">
        <div
          ref={(node) => {
            list.current = node;
            return queueMotion(node);
          }}
          role="group"
          aria-label="Conversations"
          tabIndex={-1}
          className="relative isolate flex flex-col gap-1 outline-none" // lint-ok: outline - only takes focus when there is no row to take it
        >
          {shown.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={item.id === openId || undefined}
              onClick={() => open(item.id)}
              className="sn-focus relative grid w-full cursor-pointer gap-0.5 rounded-xl border border-transparent px-3 py-2.5 text-start text-sm transition-colors hover:bg-accent aria-[current]:bg-foreground aria-[current]:text-background in-data-gliding:aria-[current]:bg-transparent in-data-gliding:aria-[current]:text-foreground"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span dir="auto" className="truncate font-semibold">{item.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums in-data-ghost:text-background">{item.waiting}</span>
              </span>
              <span dir="auto" className="truncate">{item.subject}</span>
              <span className="flex min-w-0 items-center gap-2">
                {item.urgent ? <Badge tone="warning">{item.urgent}</Badge> : null}
                <span dir="auto" className="truncate text-xs leading-5 text-muted-foreground in-data-ghost:text-background">{item.lines.at(-1)!.text}</span>
              </span>
            </button>
          ))}
          <Glider invert match="[aria-current]" className="rounded-xl" />
        </div>
        {shown.length ? null : (
          <Empty className="py-10">
            <EmptyMedia>
              <EmptyArt name={needle ? 'search' : 'start'} />
            </EmptyMedia>
            <EmptyTitle>{needle ? 'No conversation matches' : 'Everyone has an answer'}</EmptyTitle>
            <EmptyDescription>{needle ? 'Try a name or an order number.' : 'New messages show up here.'}</EmptyDescription>
            {needle ? (
              <EmptyActions>
                <Button variant="outline" size="sm" onClick={() => filter(view, '')}>
                  Show all
                </Button>
              </EmptyActions>
            ) : null}
          </Empty>
        )}
      </div>
    </div>
  );

  const conversation = (
    <div ref={thread} className="relative flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 p-3 ps-5">
        {split ? null : (
          <Button
            variant="ghost"
            size="icon"
            className="-ms-3"
            aria-label="Back to the queue"
            onClick={() => {
              moveFocus.current = 'queue';
              setReading(false);
            }}
          >
            <ArrowLeftIcon className="rtl:-scale-x-100" />
          </Button>
        )}
        <div className="min-w-0 flex-1">
          <h2 ref={heading} tabIndex={-1} className="sn-focus truncate rounded-sm text-base font-semibold">
            {ticket.subject}
          </h2>
          <p className="truncate text-xs text-muted-foreground">
            {ticket.name}, order {ticket.order.id}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={resolve} aria-label={ticket.done ? 'Reopen conversation' : 'Mark done'}>
          {ticket.done ? <RotateCcwIcon aria-hidden="true" /> : <CheckIcon aria-hidden="true" />}
          <span className="max-sm:hidden">{ticket.done ? 'Reopen' : 'Mark done'}</span>
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Customer details"
          aria-expanded={wide ? customerShown : sheet}
          onClick={toggleCustomer}
        >
          <PanelRightIcon className="rtl:-scale-x-100" />
        </Button>
      </header>
      <Conversation key={ticket.id} className="flex-1 [&_[data-slot=conversation-spacer]]:hidden">
        <ConversationContent className="min-h-full justify-end">
          {ticket.lines.map((line, index) => {
            const mine = line.from === 'team';
            return (
              <Message key={index} from={mine ? 'user' : 'assistant'} name={mine ? 'Maja Lindqvist' : ticket.name}>
                <p className="px-1 text-xs text-muted-foreground">
                  {mine ? 'You' : ticket.name.split(' ')[0]}, {line.time}
                </p>
                <MessageContent variant="bubble" className={mine ? 'bg-foreground whitespace-pre-wrap text-background' : 'w-fit bg-block whitespace-pre-wrap text-foreground'}>
                  {line.text}
                </MessageContent>
              </Message>
            );
          })}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <AutoHeight key={`reply-${ticket.id}`} className="shrink-0">
        <div className="p-2">
          <Reply
            name={ticket.name}
            order={ticket.order.id}
            state={reply}
            words={words}
            onChange={(next) => setReply(ticket.id, next)}
            onAskDraft={askDraft}
            onSend={send}
          />
        </div>
      </AutoHeight>
    </div>
  );

  const customer: ReactNode = <Customer key={ticket.id} ticket={ticket} label={labels[ticket.id] ?? 'none'} onSendLabel={sendLabel} />;

  return (
    <main className="flex h-dvh min-h-128 flex-col bg-background p-2 text-foreground">
      {split ? (
        <ResizablePanelGroup key={wide ? 'three' : 'two'} className="min-h-0 flex-1">
          <ResizablePanel id="queue" defaultSize={wide ? 312 : 272} minSize={232} maxSize={420} groupResizeBehavior="preserve-pixel-size">
            {queue}
          </ResizablePanel>
          <ResizableHandle aria-label="Resize the queue" />
          <ResizablePanel id="conversation" minSize={360}>
            {conversation}
          </ResizablePanel>
          {wide ? (
            <>
              <ResizableHandle aria-label="Resize customer details" />
              <ResizablePanel
                id="customer"
                panelRef={customerPanel}
                defaultSize={304}
                minSize={256}
                maxSize={400}
                collapsible
                groupResizeBehavior="preserve-pixel-size"
                onResize={(size) => setCustomerShown(size.inPixels > 0)}
              >
                <aside aria-label="Customer" className="h-full overflow-y-auto" inert={!customerShown}>
                  {customer}
                </aside>
              </ResizablePanel>
            </>
          ) : null}
        </ResizablePanelGroup>
      ) : (
        <div className="min-h-0 flex-1 overflow-hidden rounded-xl bg-card text-card-foreground">{reading ? conversation : queue}</div>
      )}
      {wide ? null : (
        <Drawer side="inline-end" open={sheet} onOpenChange={setSheet}>
          <DrawerContent>
            <DrawerTitle className="sr-only">Customer details</DrawerTitle>
            <DrawerBody className="p-0">{customer}</DrawerBody>
          </DrawerContent>
        </Drawer>
      )}
      <Toaster position="bottom-start" className="sm:w-72" />
    </main>
  );
}
