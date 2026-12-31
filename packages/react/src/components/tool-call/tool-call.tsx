'use client';

import { ChevronDownIcon, RotateCcwIcon } from 'lucide-react';
import { createContext, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible/collapsible.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { StatusIcon, type StatusIconStatus } from '../status-icon/status-icon.tsx';
import { Swap } from '../swap/swap.tsx';
import { ToolValue } from './tool-value.tsx';

export type ToolState =
  | 'input-streaming'
  | 'input-available'
  | 'approval-requested'
  | 'approval-responded'
  | 'output-available'
  | 'output-error'
  | 'output-denied';

/** One tool call. A tool part of an AI SDK message fits as it is. */
export interface ToolPart {
  /** `tool-<name>`, or `dynamic-tool` together with `toolName`. */
  type: string;
  toolCallId: string;
  toolName?: string;
  /** A readable name, instead of the tool’s own. */
  title?: string;
  state: ToolState;
  /** May be missing or half there while it streams. */
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: { id: string; approved?: boolean; reason?: string };
  /** How long it took, in milliseconds. Measured on screen when you leave it out. */
  duration?: number;
}

/** How one tool is shown. Every function is optional and gets possibly unfinished data. */
export interface ToolRenderer {
  /** The name in the row. */
  title?: string;
  /** A few words beside the name, such as the order number. */
  summary?: (part: ToolPart) => ReactNode;
  input?: (input: unknown, part: ToolPart) => ReactNode;
  output?: (output: unknown, part: ToolPart) => ReactNode;
}

export type ToolRenderers = Record<string, ToolRenderer>;

type Phase = 'running' | 'approval' | 'done' | 'failed' | 'denied';

export function toolName(part: ToolPart): string {
  return part.toolName ?? part.type.replace(/^tool-/, '');
}

export function toolPhase(part: ToolPart): Phase {
  if (part.state === 'output-available') return 'done';
  if (part.state === 'output-error') return 'failed';
  if (part.state === 'output-denied') return 'denied';
  if (part.state === 'approval-requested') return 'approval';
  if (part.state === 'approval-responded' && part.approval?.approved === false) return 'denied';
  return 'running';
}

const ICON: Record<Phase, StatusIconStatus> = {
  running: 'pending',
  approval: 'warning',
  done: 'success',
  failed: 'error',
  denied: 'idle',
};

const defaultLabels = defineLabels({
  running: 'Running',
  approval: 'Needs approval',
  done: 'Done',
  failed: 'Failed',
  denied: 'Denied',
  input: 'Input',
  output: 'Result',
  error: 'Error',
  noInput: 'No input yet',
  retry: 'Try again',
  working: 'Working on step {step}',
  waiting: 'Waiting for your approval',
  used: { one: 'Used {count} tool', other: 'Used {count} tools' },
  someFailed: { other: '{count} failed' },
  stopped: { other: '{count} not run' },
  toolFailed: '{name} failed',
});

export type ToolCallLabels = typeof defaultLabels;

const GroupContext = createContext<{ grouped: boolean; renderers: ToolRenderers }>({ grouped: false, renderers: {} });

function useDuration(locale: string): (milliseconds: number) => string {
  return (milliseconds) =>
    milliseconds < 1000
      ? numberFormat(locale, { style: 'unit', unit: 'millisecond', maximumFractionDigits: 0 }).format(milliseconds)
      : numberFormat(locale, { style: 'unit', unit: 'second', maximumFractionDigits: 1 }).format(milliseconds / 1000);
}

/** How long a call was seen running. Nothing for a call that was already over. */
function useMeasured(running: boolean): number | undefined {
  const [measured, setMeasured] = useState<number>();
  const since = useRef<number>(undefined);
  useEffect(() => {
    if (running) since.current ??= performance.now();
    else if (since.current !== undefined) {
      setMeasured(performance.now() - since.current);
      since.current = undefined;
    }
  }, [running]);
  return measured;
}

/** The first short text in the input, which is usually what the call is about. */
function gist(input: unknown): string | undefined {
  if (typeof input === 'string') return input;
  if (!input || typeof input !== 'object') return undefined;
  const found = Object.values(input).find((value) => typeof value === 'string' || typeof value === 'number');
  return found === undefined ? undefined : String(found);
}

function Section({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1">
      <p className="text-xs font-medium text-muted-foreground">{name}</p>
      {children}
    </div>
  );
}

export interface ToolCallProps extends Omit<ComponentProps<'div'>, 'part'> {
  /** The call, as your backend reports it. */
  part: ToolPart;
  /** Ways to show particular tools, by tool name. Also set on the group. */
  renderers?: ToolRenderers;
  /** Shows a retry button when the call failed. */
  onRetry?: (part: ToolPart) => void;
  /** Whether the details show. */
  open?: boolean;
  /**
   * Whether they show at first. A failed call starts open.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the reader opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<ToolCallLabels>;
}

/** One tool call: what ran, how it went, and on request what went in and came out. */
function ToolCall({
  part,
  renderers: own,
  onRetry,
  open,
  defaultOpen = false,
  onOpenChange,
  labels: ownLabels,
  className,
  children,
  ...props
}: ToolCallProps) {
  const group = use(GroupContext);
  const labels = useLabels('tool-call', defaultLabels, ownLabels);
  const locale = useLocale();
  const format = useDuration(locale);
  const phase = toolPhase(part);
  const name = toolName(part);
  const renderer = (own ?? group.renderers)[name];
  const title = part.title ?? renderer?.title ?? name;
  const measured = useMeasured(phase === 'running');
  const duration = part.duration ?? measured;
  const [choice, setChoice] = useState<boolean>();
  const isOpen = open ?? choice ?? (defaultOpen || phase === 'failed');
  const summary = renderer?.summary ? renderer.summary(part) : gist(part.input);
  const loose = phase === 'running' || phase === 'failed' || phase === 'approval';
  const before = useRef(phase);
  const trigger = useRef<HTMLButtonElement>(null);
  /** Somebody pressed retry, and its button is about to go. */
  const retried = useRef(false);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useLayoutEffect(() => {
    if (phase === 'failed' || !retried.current) return;
    retried.current = false;
    // Its focus goes to the row, not to the top of the page.
    if (document.activeElement === document.body) trigger.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (phase === 'failed' && before.current !== 'failed') announce(fillLabel(locale, labels.toolFailed, { name: title }));
    before.current = phase;
  }, [phase, labels, locale, title]);

  const Item = (group.grouped ? 'li' : 'div') as 'div';
  return (
    <Item
      data-slot="tool-call"
      data-state={part.state}
      data-loose={loose ? '' : undefined}
      className={cn(
        'min-w-0 overflow-x-clip list-none rounded-lg border border-transparent bg-block text-sm text-foreground [transition:border-radius_var(--spring-loose),margin_var(--spring-loose)] motion-reduce:transition-none',
        'data-loose:rounded-xl!',
        className,
      )}
      {...props}
    >
      <Collapsible
        open={isOpen}
        onOpenChange={(next) => {
          setChoice(next);
          onOpenChange?.(next);
        }}
      >
        <CollapsibleTrigger ref={trigger} className="sn-focus-inset flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-[inherit] px-3 py-1.5 text-start pointer-coarse:min-h-11">
          <StatusIcon status={ICON[phase]} />
          <span className="min-w-0 shrink-0 truncate font-medium max-w-[60%]">{title}</span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{summary}</span>
          {phase === 'done' ? (
            <span className="sr-only">{labels.done}</span>
          ) : (
            <span className="shrink-0 text-muted-foreground">
              <Swap value={phase}>{labels[phase]}</Swap>
            </span>
          )}
          {duration !== undefined && phase === 'done' ? (
            <span className="shrink-0 text-muted-foreground tabular-nums">{format(duration)}</span>
          ) : null}
          <ChevronDownIcon
            aria-hidden="true"
            className={cn('size-4 shrink-0 text-muted-foreground [transition:rotate_var(--spring-move)] motion-reduce:transition-none', isOpen && 'rotate-180')}
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid gap-3 px-3 pt-1 pb-3 ps-9">
            <Section name={labels.input}>
              {part.input === undefined ? (
                <p className="text-muted-foreground">{labels.noInput}</p>
              ) : (
                (renderer?.input?.(part.input, part) ?? <ToolValue value={part.input} />)
              )}
            </Section>
            {phase === 'done' && part.output !== undefined ? (
              <Section name={labels.output}>{renderer?.output?.(part.output, part) ?? <ToolValue value={part.output} />}</Section>
            ) : null}
            {phase === 'failed' ? (
              <Section name={labels.error}>
                <p className="wrap-anywhere text-destructive-ink">{part.errorText ?? labels.failed}</p>
                {onRetry ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-1 justify-self-start"
                    onClick={() => {
                      retried.current = true;
                      onRetry(part);
                    }}
                  >
                    <RotateCcwIcon />
                    {labels.retry}
                  </Button>
                ) : null}
              </Section>
            ) : null}
          </div>
        </CollapsibleContent>
      </Collapsible>
      {children ? <div className="px-1 pb-1">{children}</div> : null}
    </Item>
  );
}

export interface ToolCallGroupProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The calls, in order. */
  parts: ToolPart[];
  /** Ways to show particular tools, by tool name. */
  renderers?: ToolRenderers;
  /** Shows a retry button on failed calls. */
  onRetry?: (part: ToolPart) => void;
  /** Whether the steps show. Leave it out and they fold away once all have succeeded. */
  open?: boolean;
  /** Whether they show at first. */
  defaultOpen?: boolean;
  /** Called when the reader opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<ToolCallLabels>;
  /** Your own rows, when the default `ToolCall` for each part is not enough. */
  children?: ReactNode;
}

/** How long the finished steps stay before they fold into the summary. */
const LINGER = 700;

/** Several calls in a row, cut from one block. The one at work comes loose; when all are done they fold into one line. */
function ToolCallGroup({
  parts,
  renderers = {},
  onRetry,
  open,
  defaultOpen,
  onOpenChange,
  labels: ownLabels,
  className,
  children,
  ...props
}: ToolCallGroupProps) {
  const labels = useLabels('tool-call', defaultLabels, ownLabels);
  const locale = useLocale();
  const format = useDuration(locale);
  const phases = parts.map(toolPhase);
  const failed = phases.filter((phase) => phase === 'failed').length;
  const waiting = phases.includes('approval');
  const busy = waiting || phases.includes('running');
  // A call that was refused or stopped did not run, so the group is not a success to fold away.
  const denied = phases.filter((phase) => phase === 'denied').length;
  const settled = !busy && failed === 0 && denied === 0;
  const notRun = !busy && failed === 0 && denied > 0;
  const [choice, setChoice] = useState<boolean>();
  // A group that arrives finished starts folded; one that finishes here waits a moment.
  const [folded, setFolded] = useState(settled);
  const isOpen = open ?? choice ?? defaultOpen ?? !folded;
  const measured = useMeasured(busy);
  const sum = parts.every((part) => part.duration !== undefined) ? parts.reduce((total, part) => total + (part.duration ?? 0), 0) : measured;
  const current = phases.findIndex((phase) => phase === 'running' || phase === 'approval');
  const summary = waiting
    ? labels.waiting
    : busy
      ? fillLabel(locale, labels.working, { step: current + 1 })
      : notRun
        ? fillLabel(locale, labels.stopped, { count: denied })
        : fillLabel(locale, labels.used, { count: parts.length - denied });
  const last = useRef({ busy, failed });
  const steps = useRef<HTMLOListElement>(null);
  /** It is time to fold, but somebody is still in one of the steps. */
  const heldOpen = useRef(false);
  const context = useMemo(() => ({ grouped: true, renderers }), [renderers]);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  if (!settled && folded) setFolded(false);
  useEffect(() => {
    if (!settled) return;
    const timer = setTimeout(() => {
      heldOpen.current = steps.current?.contains(document.activeElement) ?? false;
      if (!heldOpen.current) setFolded(true);
    }, LINGER);
    return () => clearTimeout(timer);
  }, [settled]);

  useEffect(() => {
    // A failure that ends the run has been named by the call itself, and must not be talked over.
    if (last.current.busy && !busy && failed <= last.current.failed) announce(failed ? fillLabel(locale, labels.someFailed, { count: failed }) : summary);
    last.current = { busy, failed };
  }, [busy, failed, labels, locale, summary]);

  if (!parts.length && !children) return null;

  return (
    <div data-slot="tool-call-group" className={cn('min-w-0 overflow-x-clip text-sm', className)} {...props}>
      <Collapsible
        open={isOpen}
        onOpenChange={(next) => {
          setChoice(next);
          onOpenChange?.(next);
        }}
      >
        <CollapsibleTrigger
          data-slot="tool-call-summary"
          className={cn(
            'sn-focus-inset flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg border border-transparent bg-block px-3 py-1.5 text-start text-foreground [transition:border-radius_var(--spring-loose)] motion-reduce:transition-none pointer-coarse:min-h-11',
            isOpen && 'rounded-b-cut',
          )}
        >
          <StatusIcon status={busy ? (waiting ? 'warning' : 'pending') : failed ? 'error' : notRun ? 'warning' : 'success'} />
          <span className="min-w-0 flex-1 truncate font-medium">
            <Swap value={summary}>{summary}</Swap>
          </span>
          {failed ? <span className="shrink-0 text-destructive-ink">{fillLabel(locale, labels.someFailed, { count: failed })}</span> : null}
          {!busy && sum !== undefined ? <span className="shrink-0 text-muted-foreground tabular-nums">{format(sum)}</span> : null}
          <ChevronDownIcon
            aria-hidden="true"
            className={cn('size-4 shrink-0 text-muted-foreground [transition:rotate_var(--spring-move)] motion-reduce:transition-none', isOpen && 'rotate-180')}
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <GroupContext value={context}>
            <ol
              ref={steps}
              data-slot="tool-call-steps"
              onBlur={(event) => {
                if (!heldOpen.current || event.currentTarget.contains(event.relatedTarget)) return;
                heldOpen.current = false;
                setFolded(true);
              }}
              className={cn(
                'sn-cut-y py-0.5 *:rounded-cut! *:data-loose:rounded-xl! *:last:rounded-b-lg!',
                // The steps around a loose one make room and round off where they face it.
                '[&>li:has(+[data-loose])]:rounded-b-lg! [&>[data-loose]+li]:rounded-t-lg! *:data-loose:my-0.5 *:data-loose:last:mb-0',
              )}
            >
              {children ?? parts.map((part) => <ToolCall key={part.toolCallId} part={part} onRetry={onRetry} labels={ownLabels} />)}
            </ol>
          </GroupContext>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

export { ToolCall, ToolCallGroup, ToolValue };
