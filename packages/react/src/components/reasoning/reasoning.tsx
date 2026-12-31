'use client';

import { ChevronDownIcon } from 'lucide-react';
import { createContext, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { Collapsible, CollapsibleContent, CollapsibleTrigger, type CollapsibleContentProps, type CollapsibleProps } from '../collapsible/collapsible.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Swap } from '../swap/swap.tsx';

/** How long the window stays after the thinking ends, before it folds. */
const LINGER = 600;

const defaultLabels = defineLabels({
  thinking: 'Thinking',
  thought: 'Reasoning',
  thoughtFor: 'Thought for {time}',
  content: 'Reasoning',
});

export type ReasoningLabels = typeof defaultLabels;

interface ReasoningState {
  streaming: boolean;
  /** True while the small window follows the text, before the reader has chosen. */
  peeking: boolean;
  seconds: number | undefined;
  labels: ReasoningLabels;
}

const ReasoningContext = createContext<ReasoningState | null>(null);

function useReasoning(): ReasoningState {
  const state = use(ReasoningContext);
  if (!state) throw new Error('ReasoningTrigger and ReasoningContent go inside Reasoning.');
  return state;
}

export interface ReasoningProps extends Omit<CollapsibleProps, 'open' | 'defaultOpen' | 'onOpenChange'> {
  /**
   * Whether the thinking is still coming in.
   * @default false
   */
  streaming?: boolean;
  /** How long it thought, in seconds. Measured on screen when you leave it out. */
  duration?: number;
  /** Whether it is open. Passing it turns the automatic window off. */
  open?: boolean;
  /**
   * Whether finished reasoning starts open.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the reader opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<ReasoningLabels>;
}

/** The thinking before an answer: a small window while it streams, one line afterwards. */
function Reasoning({
  streaming = false,
  duration,
  open,
  defaultOpen = false,
  onOpenChange,
  labels: own,
  className,
  children,
  ...props
}: ReasoningProps) {
  const labels = useLabels('reasoning', defaultLabels, own);
  const locale = useLocale();
  const [choice, setChoice] = useState<boolean>();
  const [lingering, setLingering] = useState(false);
  const [measured, setMeasured] = useState<number>();
  const since = useRef<number>(undefined);
  const [wasStreaming, setWasStreaming] = useState(streaming);
  // Set during render, so the window never closes for a frame before it lingers.
  if (wasStreaming !== streaming) {
    setWasStreaming(streaming);
    setLingering(!streaming);
  }
  const auto = choice === undefined && open === undefined;
  const peeking = auto && (streaming || lingering);
  const isOpen = open ?? choice ?? (streaming || lingering || defaultOpen);
  const seconds = duration ?? measured;

  const time = (value: number): string =>
    numberFormat(locale, { style: 'unit', unit: 'second', unitDisplay: 'long', maximumFractionDigits: 0 }).format(
      Math.max(1, value),
    );

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (!lingering) return;
    const timer = setTimeout(() => setLingering(false), LINGER);
    return () => clearTimeout(timer);
  }, [lingering]);

  useEffect(() => {
    if (streaming) {
      since.current = performance.now();
      announce(labels.thinking);
    } else if (since.current !== undefined) {
      const spent = (performance.now() - since.current) / 1000;
      since.current = undefined;
      setMeasured(spent);
      announce(fillLabel(locale, labels.thoughtFor, { time: time(duration ?? spent) }));
    }
    // Only the start and the end are news.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streaming]);

  const state = useMemo(() => ({ streaming, peeking, seconds, labels }), [streaming, peeking, seconds, labels]);

  return (
    <ReasoningContext value={state}>
      <Collapsible
        data-slot="reasoning"
        data-streaming={streaming ? '' : undefined}
        className={cn('overflow-x-clip text-sm', className)}
        open={isOpen}
        onOpenChange={(next) => {
          setChoice(next);
          onOpenChange?.(next);
        }}
        {...props}
      >
        {children}
      </Collapsible>
    </ReasoningContext>
  );
}

export interface ReasoningTriggerProps extends Omit<ComponentProps<typeof CollapsibleTrigger>, 'children'> {
  /** Your own wording, instead of “Thought for 8 seconds”. */
  children?: ReactNode;
}

/** The one line that stays: it says what happened and opens the text. */
function ReasoningTrigger({ className, children, ...props }: ReasoningTriggerProps) {
  const { streaming, seconds, labels } = useReasoning();
  const locale = useLocale();
  const text = streaming
    ? labels.thinking
    : seconds === undefined
      ? labels.thought
      : fillLabel(locale, labels.thoughtFor, {
          time: numberFormat(locale, { style: 'unit', unit: 'second', unitDisplay: 'long', maximumFractionDigits: 0 }).format(
            Math.max(1, seconds),
          ),
        });
  return (
    <CollapsibleTrigger
      data-slot="reasoning-trigger"
      className={cn(
        'group/trigger sn-focus sn-target relative -mx-2 inline-flex min-h-8 max-w-full cursor-pointer items-center gap-2 rounded-md px-2 text-muted-foreground transition-colors hover:text-foreground',
        className,
      )}
      {...props}
    >
      {streaming ? <Spinner label="" className="size-4" /> : null}
      <span className="min-w-0 text-start">{children ?? <Swap value={text}>{text}</Swap>}</span>
      <ChevronDownIcon
        aria-hidden="true"
        className="size-4 shrink-0 [transition:rotate_var(--spring-move)] group-data-panel-open/trigger:rotate-180 motion-reduce:transition-none"
      />
    </CollapsibleTrigger>
  );
}

export interface ReasoningContentProps extends CollapsibleContentProps {}

/** The text. While it streams, three lines follow its end. */
function ReasoningContent({ className, children, ...props }: ReasoningContentProps) {
  const { peeking, labels } = useReasoning();
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = box.current;
    if (element && peeking) element.scrollTop = element.scrollHeight;
  });

  return (
    <CollapsibleContent {...props}>
      <div className="pt-1">
        <div
          ref={box}
          data-slot="reasoning-content"
          data-peeking={peeking ? '' : undefined}
          // Not a region: a thread has many of these, and they would all be landmarks with one name.
          role="group"
          aria-label={labels.content}
          tabIndex={peeking ? undefined : 0}
          dir="auto"
          className={cn(
            'sn-focus-inset rounded-xl bg-block px-3 py-2.5 leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground',
            // Measured from the bottom, so a first short line is never washed out.
            peeking ? 'max-h-23 overflow-hidden [mask-image:linear-gradient(to_top,black_3.25rem,transparent_5.75rem)]' : 'max-h-72 overflow-y-auto',
            className,
          )}
        >
          {children}
        </div>
      </div>
    </CollapsibleContent>
  );
}

export { Reasoning, ReasoningContent, ReasoningTrigger };
