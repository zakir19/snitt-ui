'use client';

import { ArrowDownIcon } from 'lucide-react';
import { memo, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { CopyButton } from '../copy-button/copy-button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { StatusIcon } from '../status-icon/status-icon.tsx';
import { parseAnsi, tail, type AnsiColor, type AnsiSegment } from './ansi.ts';

const INK: Record<AnsiColor, string> = {
  black: 'text-muted-foreground',
  red: 'text-destructive-ink',
  green: 'text-success-ink',
  yellow: 'text-warning-ink',
  blue: 'text-info-ink',
  magenta: 'text-primary-ink',
  cyan: 'text-info-ink',
  white: 'text-foreground',
};

const FILL: Record<AnsiColor, string> = {
  black: 'bg-secondary text-secondary-foreground',
  red: 'bg-destructive-soft text-destructive-ink',
  green: 'bg-success-soft text-success-ink',
  yellow: 'bg-warning-soft text-warning-ink',
  blue: 'bg-info-soft text-info-ink',
  magenta: 'bg-primary-soft text-primary-ink',
  cyan: 'bg-info-soft text-info-ink',
  white: 'bg-secondary text-secondary-foreground',
};

const classOf = (segment: AnsiSegment): string =>
  cn(
    segment.color && INK[segment.color],
    segment.background && FILL[segment.background],
    segment.dim && 'text-muted-foreground',
    segment.bold && 'font-bold',
    segment.italic && 'italic',
    segment.underline && 'underline',
    segment.inverse && 'bg-foreground text-background',
  );

interface LineProps {
  segments: AnsiSegment[];
  /** Changes when the line does, so finished lines are not drawn again. */
  stamp: string;
}

const Line = memo(
  function Line({ segments }: LineProps) {
    return (
      <div className="min-h-5 [contain-intrinsic-size:auto_1.25rem] [content-visibility:auto]">
        {segments.map((segment, index) => (
          <span key={index} className={classOf(segment) || undefined}>
            {segment.text}
          </span>
        ))}
      </div>
    );
  },
  (before, after) => before.stamp === after.stamp,
);

const defaultLabels = defineLabels({
  output: 'Terminal output',
  running: 'Running',
  succeeded: 'Finished',
  failed: 'Exit code {code}',
  dropped: { one: '{count} earlier line not shown', other: '{count} earlier lines not shown' },
  copy: 'Copy output',
  end: 'Jump to the end',
  empty: 'No output',
});

export type TerminalLabels = typeof defaultLabels;

export interface TerminalProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  /** Everything printed so far, escape codes and all. */
  output: string;
  /** Usually the command. */
  title?: string;
  /**
   * Whether the command is still running.
   * @default false
   */
  running?: boolean;
  /** How it ended. */
  exitCode?: number;
  /**
   * How many lines are kept on screen. Older ones are dropped.
   * @default 1000
   */
  maxLines?: number;
  /**
   * Whether long lines wrap instead of scrolling sideways.
   * @default true
   */
  wrap?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<TerminalLabels>;
}

/** Output of a command, in the theme’s colours. It follows the end until you scroll up. */
function Terminal({
  output,
  title,
  running = false,
  exitCode,
  maxLines = 1000,
  wrap = true,
  labels: own,
  className,
  ...props
}: TerminalProps) {
  const labels = useLabels('terminal', defaultLabels, own);
  const locale = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);
  const { lines, dropped, plain } = useMemo(() => {
    const kept = tail(output, maxLines);
    const parsed = output ? parseAnsi(kept.text) : [];
    return { lines: parsed, dropped: kept.dropped, plain: parsed.map((line) => line.map((part) => part.text).join('')).join('\n') };
  }, [output, maxLines]);
  const failed = exitCode !== undefined && exitCode !== 0;
  const state = running ? labels.running : failed ? fillLabel(locale, labels.failed, { code: String(exitCode) }) : labels.succeeded;

  useLayoutEffect(() => {
    const element = box.current;
    if (element && following) element.scrollTop = element.scrollHeight;
  }, [lines, following]);

  return (
    <div
      data-slot="terminal"
      data-running={running ? '' : undefined}
      data-failed={!running && failed ? '' : undefined}
      className={cn('group/terminal flex min-w-0 flex-col gap-0.5 text-sm', className)}
      {...props}
    >
      {/* A failed run breaks its header loose from the output, so it shows in shape too. */}
      <div
        data-slot="terminal-header"
        className="flex min-h-10 items-center gap-2 rounded-t-xl rounded-b-cut border border-transparent bg-block ps-3 pe-1 [transition:border-radius_var(--spring-loose),margin_var(--spring-loose)] group-data-failed/terminal:mb-1.5 group-data-failed/terminal:rounded-b-xl motion-reduce:transition-none"
      >
        <StatusIcon status={running ? 'pending' : failed ? 'error' : 'success'} />
        {/* A command reads left to right and is cut at its end, on the side the page starts from. */}
        <span data-slot="terminal-title" title={title} className="min-w-0 flex-1 truncate font-mono text-xs font-medium [direction:ltr] rtl:text-end">
          {title}
        </span>
        <span
          // A new element per state, so the result arrives instead of the word just changing.
          key={running ? 'running' : 'done'}
          className={cn(
            !running && !failed ? 'sr-only' : 'shrink-0 text-xs font-medium',
            failed ? 'text-destructive-ink' : 'text-muted-foreground',
            !running && failed && '[transition:opacity_120ms,scale_var(--spring-pop)] starting:scale-92 starting:opacity-0 motion-reduce:starting:scale-100',
          )}
        >
          {state}
        </span>
        <CopyButton value={plain} size="icon-sm" variant="ghost" aria-label={labels.copy} disabled={!plain} />
      </div>
      <div className="relative min-w-0">
        <div
          ref={box}
          role="log"
          // A build prints far too much to be read out. The state is in the header.
          aria-live="off"
          aria-label={labels.output}
          tabIndex={0}
          dir="ltr"
          data-slot="terminal-output"
          onScroll={(event) => {
            const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
            setFollowing(scrollHeight - scrollTop - clientHeight < 8);
          }}
          className={cn(
            'sn-focus-inset max-h-72 overflow-auto rounded-t-cut rounded-b-xl border border-transparent bg-block px-3 py-2.5 text-start font-mono text-xs leading-5 text-foreground [transition:border-radius_var(--spring-loose)] group-data-failed/terminal:rounded-t-xl motion-reduce:transition-none',
            wrap ? 'whitespace-pre-wrap wrap-anywhere' : 'whitespace-pre',
          )}
        >
          {dropped ? <div className="text-muted-foreground">{fillLabel(locale, labels.dropped, { count: dropped })}</div> : null}
          {lines.map((segments, index) => (
            <Line key={dropped + index} segments={segments} stamp={JSON.stringify(segments)} />
          ))}
          {!output && !running ? <div className="text-muted-foreground">{labels.empty}</div> : null}
          {running ? <span aria-hidden="true" data-slot="terminal-cursor" className="snitt-terminal-cursor inline-block h-3.5 w-2 bg-foreground align-middle" /> : null}
        </div>
        <div
          data-slot="terminal-jump"
          data-hidden={following || undefined}
          inert={following}
          className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-end px-3 transition-[opacity,translate,visibility] duration-120 ease-snap not-data-hidden:[transition:opacity_120ms,translate_var(--spring-pop),visibility_0s] data-hidden:invisible data-hidden:translate-y-2 data-hidden:opacity-0 motion-reduce:translate-y-0!"
        >
          <Button
            variant="outline"
            size="sm"
            className="pointer-events-auto rounded-full shadow-md"
            onClick={() => {
              setFollowing(true);
              box.current?.focus({ preventScroll: true });
            }}
          >
            <ArrowDownIcon aria-hidden="true" />
            {labels.end}
          </Button>
        </div>
      </div>
    </div>
  );
}

export { parseAnsi, Terminal };
