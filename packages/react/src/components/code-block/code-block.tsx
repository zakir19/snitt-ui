import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { CopyButton } from '../copy-button/copy-button.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../tabs/tabs.tsx';
import { AsyncLines, CodeViewport } from './code-block-client.tsx';
import type { CodeBlockLabels } from './line-mark.tsx';
import { CodeLines } from './code-lines.tsx';
import { lineText, linesOf, plainLines, type CodeHighlighter, type CodeToken, type LineRange } from './tokens.ts';

export type { CodeBlockLabels } from './line-mark.tsx';
export type { CodeHighlighter, CodeToken, LineRange } from './tokens.ts';

export interface CodeBlockProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** The code. It is what the copy button copies. */
  code?: string;
  /** Lines that are already highlighted, for example on the server. */
  lines?: CodeToken[][];
  /** Your highlighter. It may return a promise; plain code is shown until then. */
  highlight?: CodeHighlighter;
  /** Passed to `highlight`, and shown when there is no file name. */
  language?: string;
  /** Shown above the code. */
  filename?: string;
  /**
   * Numbers the lines.
   * @default false
   */
  showLineNumbers?: boolean;
  /**
   * The number of the first line.
   * @default 1
   */
  startLine?: number;
  /** Lines to draw attention to. */
  highlightLines?: LineRange;
  /** Lines that were added, marked with a plus. */
  addedLines?: LineRange;
  /** Lines that were removed, marked with a minus. */
  removedLines?: LineRange;
  /**
   * Breaks long lines instead of scrolling sideways.
   * @default false
   */
  wrap?: boolean;
  /** Shows this many lines, then a button for the rest. */
  maxLines?: number;
  /**
   * Set it while the code is still arriving. It does not fold until it is done.
   * @default false
   */
  streaming?: boolean;
  /**
   * Shows the copy button.
   * @default true
   */
  copyable?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<CodeBlockLabels>;
}

/** A piece of code with its name, line marks and a copy button. */
function CodeBlock({
  code: source,
  lines: given,
  highlight,
  language,
  filename,
  showLineNumbers = false,
  startLine = 1,
  highlightLines,
  addedLines,
  removedLines,
  wrap = false,
  maxLines,
  streaming = false,
  copyable = true,
  labels,
  className,
  ...props
}: CodeBlockProps) {
  const code = source ?? (given ?? []).map(lineText).join('\n');
  const plain = given ?? plainLines(code);
  const result = !given && highlight ? highlight(code, language) : undefined;
  const lines = result && !(result instanceof Promise) ? result : plain;
  const options = {
    numbers: showLineNumbers,
    start: startLine,
    wrap,
    highlighted: linesOf(highlightLines),
    added: linesOf(addedLines),
    removed: linesOf(removedLines),
  };
  const title = filename ?? language;

  return (
    <figure
      data-slot="code-block"
      data-streaming={streaming || undefined}
      className={cn('relative m-0 min-w-0 overflow-clip rounded-xl border border-transparent bg-card text-card-foreground', className)}
      {...props}
    >
      {title ? (
        <>
          <figcaption data-slot="code-block-header" className="flex min-h-10 items-center gap-2 ps-4 pe-1.5">
            <span dir="ltr" className="min-w-0 flex-1 truncate text-start font-mono text-xs text-muted-foreground rtl:text-end">
              {title}
            </span>
            {copyable ? <CopyButton value={code} variant="ghost" size="icon-sm" /> : null}
          </figcaption>
          <div aria-hidden="true" className="sn-slice" />
        </>
      ) : copyable ? (
        // Code always runs left to right, so the button stays clear of where its lines start. The
        // strip behind it reaches the edge, or the end of a long line would show beside the button.
        <CopyButton value={code} variant="ghost" size="icon-sm" dir="ltr" className="absolute inset-e-1.5 top-1.5 z-1 bg-card before:absolute before:-inset-y-1 before:inset-s-0 before:-inset-e-1.5 before:-z-1 before:bg-card" />
      ) : null}
      <CodeViewport floating={!title && copyable} name={title} total={plain.length} maxLines={streaming ? undefined : maxLines} labels={labels}>
        {result instanceof Promise ? (
          <AsyncLines promise={result} plain={plain} {...options} />
        ) : (
          <CodeLines lines={lines} {...options} />
        )}
      </CodeViewport>
    </figure>
  );
}

export interface CodeBlockTab extends Omit<CodeBlockProps, 'filename' | 'title'> {
  /** What identifies the tab. */
  value: string;
  /** The text on the tab. */
  label: string;
}

export interface CodeBlockTabsProps extends Omit<ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** One tab for each file or package manager. */
  items: readonly CodeBlockTab[];
  /** The tab shown first. The first item without it. */
  defaultValue?: string;
  /**
   * Names the row of tabs for screen readers.
   * @default 'Versions'
   */
  label?: string;
}

/** Several pieces of code behind tabs: files, or one command per package manager. */
function CodeBlockTabs({ items, defaultValue, label = 'Versions', className, ...props }: CodeBlockTabsProps) {
  return (
    <Tabs
      data-slot="code-block-tabs"
      defaultValue={defaultValue ?? items[0]?.value}
      className={cn('gap-0 overflow-clip rounded-xl border border-transparent bg-card text-card-foreground', className)}
      {...props}
    >
      <div className="min-w-0 px-0.5 pt-1">
        {/* The cut below separates the tabs from the code, so the list needs no line of its own. */}
        <TabsList variant="line" aria-label={label} className="shadow-none">
          {items.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <div aria-hidden="true" className="sn-slice" />
      <AutoHeight>
        {/* Code is read, not watched arriving: it is swapped at once while the mark travels. */}
        {items.map(({ value, label: _, ...item }) => (
          <TabsContent key={value} value={value} className="[transition:none] data-starting-style:translate-x-0! data-starting-style:opacity-100!">
            <CodeBlock {...item} className={cn('rounded-none border-0', item.className)} />
          </TabsContent>
        ))}
      </AutoHeight>
    </Tabs>
  );
}

export { CodeBlock, CodeBlockTabs };
