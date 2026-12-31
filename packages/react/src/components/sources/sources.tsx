'use client';

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { ChevronDownIcon, ExternalLinkIcon, FileTextIcon } from 'lucide-react';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { Collapsible, CollapsibleContent, CollapsibleTrigger, type CollapsibleContentProps, type CollapsibleProps } from '../collapsible/collapsible.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { PopoverContent } from '../popover/popover.tsx';

/** A place an answer came from. The source parts of an AI SDK message fit as they are. */
export interface SourceData {
  sourceId: string;
  title?: string;
  url?: string;
  /** For documents without an address. */
  filename?: string;
  /** A short passage that was used. */
  snippet?: string;
  /** The page in a document, or a label such as “pages 4 to 6”. */
  page?: number | string;
}

/**
 * The address if it is safe to follow, otherwise nothing. Model output can hold
 * anything, so only web, mail and same-site paths get through.
 */
export function safeUrl(url: string | undefined): string | undefined {
  // Browsers drop tabs and new lines, so `/\t/evil.example` would leave the site.
  if (!url || /[\t\n\r]/.test(url)) return undefined;
  if (/^\/(?![/\\])/.test(url)) return url;
  try {
    return ['http:', 'https:', 'mailto:'].includes(new URL(url).protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

/** The site, without `www`, as people know it. */
const hostOf = (url: string | undefined): string | undefined => {
  if (!url?.startsWith('http')) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
};

const titleOf = (source: SourceData): string => source.title || source.filename || hostOf(source.url) || source.sourceId;

const defaultLabels = defineLabels({
  count: { one: '{count} source', other: '{count} sources' },
  citation: 'Source {index}: {title}',
  page: 'Page {page}',
  opens: 'opens in a new tab',
  card: 'Source {index}',
});

export type SourcesLabels = typeof defaultLabels;

function Where({ source, labels }: { source: SourceData; labels: SourcesLabels }) {
  const locale = useLocale();
  const page = typeof source.page === 'number' ? fillLabel(locale, labels.page, { page: source.page }) : source.page;
  const origin = hostOf(source.url) ?? (source.title ? source.filename : undefined);
  // Without a title the site is already the name above.
  const where = [origin === titleOf(source) ? undefined : origin, page].filter(Boolean);
  return where.length ? <span className="block truncate text-muted-foreground">{where.join(' · ')}</span> : null;
}

export interface InlineCitationProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** The number in the text, starting at 1. */
  index: number;
  /** Where it came from. */
  source: SourceData;
  /** Replaces the built-in texts. */
  labels?: Partial<SourcesLabels>;
}

/** A small numbered mark in running text. Hover, focus or tap opens a card about the source. */
function InlineCitation({ index, source, labels: own, className, onClick, onFocus, onBlur, ...props }: InlineCitationProps) {
  const labels = useLabels('sources', defaultLabels, own);
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  // Focus opens the card, and the press that may follow must not close it again.
  const byFocus = useRef(false);
  const escaped = useRef(false);
  const href = safeUrl(source.url);
  const title = titleOf(source);
  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next, details) => {
        if (!next && byFocus.current && details.reason === 'trigger-press') {
          byFocus.current = false;
          return;
        }
        byFocus.current = false;
        escaped.current = details.reason === 'escape-key';
        setOpen(next);
      }}
    >
      {/* The word joiner keeps the mark on the line of the word it belongs to. */}
      <span className="whitespace-nowrap">
        {'\u2060'}
        <PopoverPrimitive.Trigger
          openOnHover
          delay={150}
          closeDelay={150}
          data-slot="inline-citation"
          aria-label={fillLabel(locale, labels.citation, { index, title })}
          className={cn(
            'sn-focus sn-target relative mx-0.5 inline-flex h-4.5 min-w-4.5 cursor-pointer items-center justify-center rounded-sm border border-transparent bg-block px-1 align-text-top text-xs font-medium text-secondary-foreground tabular-nums [transition:background-color_120ms,color_120ms,border-radius_var(--spring-loose),scale_var(--spring-pop)] active:scale-90 data-popup-open:rounded-full data-popup-open:bg-foreground data-popup-open:text-background motion-reduce:transition-none motion-reduce:active:scale-100 forced-colors:border-[ButtonText]',
            className,
          )}
          onClick={onClick}
          onFocus={(event) => {
            onFocus?.(event);
            // Escape in the card hands focus back here, which must not open it again.
            if (!open && !escaped.current && event.currentTarget.matches(':focus-visible')) {
              byFocus.current = true;
              setOpen(true);
            }
            escaped.current = false;
          }}
          onBlur={(event) => {
            onBlur?.(event);
            escaped.current = false;
          }}
          {...props}
        >
          {index}
        </PopoverPrimitive.Trigger>
      </span>
      <PopoverContent
        side="top"
        sideOffset={6}
        initialFocus={false}
        aria-label={fillLabel(locale, labels.card, { index })}
        className="grid w-72 gap-1.5 p-3 whitespace-normal"
      >
        <span className="block">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="sn-focus rounded-sm font-medium underline decoration-input underline-offset-4 wrap-anywhere hover:decoration-foreground"
            >
              {title}
              <span className="sr-only">, {labels.opens}</span>
            </a>
          ) : (
            <span className="font-medium wrap-anywhere">{title}</span>
          )}
          <Where source={source} labels={labels} />
        </span>
        {source.snippet ? <span dir="auto" className="line-clamp-4 text-muted-foreground wrap-anywhere">{source.snippet}</span> : null}
      </PopoverContent>
    </PopoverPrimitive.Root>
  );
}

export interface SourcesProps extends CollapsibleProps {}

/** The list of places an answer came from, folded under one line. */
function Sources({ className, ...props }: SourcesProps) {
  return <Collapsible data-slot="sources" className={cn('overflow-x-clip text-sm', className)} {...props} />;
}

export interface SourcesTriggerProps extends Omit<ComponentProps<typeof CollapsibleTrigger>, 'children'> {
  /** How many sources there are. */
  count: number;
  /** Your own wording, instead of “4 sources”. */
  children?: ReactNode;
  /** Replaces the built-in texts. */
  labels?: Partial<SourcesLabels>;
}

/** Says how many sources there are and shows them. */
function SourcesTrigger({ count, children, labels: own, className, ...props }: SourcesTriggerProps) {
  const labels = useLabels('sources', defaultLabels, own);
  const locale = useLocale();
  return (
    <CollapsibleTrigger
      data-slot="sources-trigger"
      className={cn(
        'group/trigger sn-focus sn-target relative -mx-2 inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-muted-foreground transition-colors hover:text-foreground',
        className,
      )}
      {...props}
    >
      {/* On a right to left page “4 sources” would otherwise read “sources 4”. */}
      {children ?? <bdi>{fillLabel(locale, labels.count, { count })}</bdi>}
      <ChevronDownIcon
        aria-hidden="true"
        className="size-4 [transition:rotate_var(--spring-move)] group-data-panel-open/trigger:rotate-180 motion-reduce:transition-none"
      />
    </CollapsibleTrigger>
  );
}

export interface SourcesListProps extends CollapsibleContentProps {}

/** Holds the sources, cut from one block. */
function SourcesList({ className, children, ...props }: SourcesListProps) {
  return (
    <CollapsibleContent {...props}>
      <ol data-slot="sources-list" className={cn('sn-cut-y pt-1', className)}>
        {children}
      </ol>
    </CollapsibleContent>
  );
}

export interface SourceProps extends Omit<ComponentProps<'li'>, 'children'> {
  /** The number in the list, the same as in the text. */
  index: number;
  /** Where it came from. */
  source: SourceData;
  /** Replaces the built-in texts. */
  labels?: Partial<SourcesLabels>;
}

/** One source in the list: a link when it has a safe address. */
function Source({ index, source, labels: own, className, ...props }: SourceProps) {
  const labels = useLabels('sources', defaultLabels, own);
  const href = safeUrl(source.url);
  const body = (
    <>
      <span className="w-5 shrink-0 text-muted-foreground tabular-nums">{index}</span>
      <span className="min-w-0 flex-1">
        <span dir="auto" className="block truncate font-medium [text-align:-webkit-match-parent] supports-[text-align:match-parent]:[text-align:match-parent]">
          {titleOf(source)}
        </span>
        <Where source={source} labels={labels} />
      </span>
      {href ? (
        <ExternalLinkIcon aria-hidden="true" className="ms-2 size-4 shrink-0 self-center text-muted-foreground rtl:-scale-x-100" />
      ) : (
        <FileTextIcon aria-hidden="true" className="ms-2 size-4 shrink-0 self-center text-muted-foreground" />
      )}
    </>
  );
  const row = 'flex items-start gap-1 rounded-[inherit] px-3 py-2';
  return (
    <li data-slot="source" className={cn('min-w-0 rounded-lg border border-transparent bg-block', className)} {...props}>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer noopener" className={cn(row, 'sn-focus-inset transition-colors hover:bg-accent')}>
          {body}
          <span className="sr-only">, {labels.opens}</span>
        </a>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}

export { InlineCitation, Source, Sources, SourcesList, SourcesTrigger };
