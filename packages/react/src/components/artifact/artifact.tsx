'use client';

import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, XIcon } from 'lucide-react';
import { use, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button } from '../button/button.tsx';
import { CodeBlock, type CodeHighlighter } from '../code-block/code-block.tsx';
import { CopyButton } from '../copy-button/copy-button.tsx';
import { DialogTitle } from '../dialog/dialog.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Swap } from '../swap/swap.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import { ArtifactContext } from './artifact-context.ts';
import { ArtifactFrame } from './artifact-frame.tsx';

export { ArtifactFrame, frameDocument, framePolicy, type ArtifactFrameProps } from './artifact-frame.tsx';
export { ArtifactLayout, type ArtifactLayoutProps } from './artifact-layout.tsx';

export type ArtifactView = 'preview' | 'code';

export interface ArtifactVersion {
  id: string;
  /** The source. It may be missing or half there while it streams. */
  content?: string;
}

const defaultLabels = defineLabels({
  view: 'View',
  preview: 'Preview',
  code: 'Code',
  download: 'Download',
  close: 'Close',
  previous: 'Previous version',
  next: 'Next version',
  version: 'Version {number} of {total}',
  writing: 'Writing',
  written: 'Finished writing',
  empty: 'Nothing here yet.',
  body: '{title}, {view}',
});

export type ArtifactLabels = typeof defaultLabels;

const EXTENSIONS: Record<string, string> = {
  html: 'html',
  markdown: 'md',
  typescript: 'ts',
  tsx: 'tsx',
  javascript: 'js',
  python: 'py',
  json: 'json',
  css: 'css',
  sql: 'sql',
  svg: 'svg',
  csv: 'csv',
};

function download(name: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser needs the address until it has taken the file.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ArtifactProps extends Omit<ComponentProps<'section'>, 'title' | 'content'> {
  /** What it is called. */
  title: string;
  /** The source, when there is only one version. */
  content?: string;
  /** Every version, oldest first. It shows the newest unless someone steps back. */
  versions?: readonly ArtifactVersion[];
  /** The `id` of the version on show, when you control it. */
  version?: string;
  /** Called with the `id` when someone steps between versions. */
  onVersionChange?: (id: string) => void;
  /**
   * What the source is, such as `html`, `markdown` or `tsx`. `html` previews in a
   * sandboxed frame.
   */
  language?: string;
  /** The name of the downloaded file. Made from the title without it. */
  filename?: string;
  /**
   * How to show the finished thing. Called with the source of the version on
   * show. Without it only `html` has a preview.
   */
  preview?: (content: string) => ReactNode;
  /** Preview or source, when you control it. */
  view?: ArtifactView;
  /** Which shows first. The preview, if there is one, without it. */
  defaultView?: ArtifactView;
  /** Called when someone switches. */
  onViewChange?: (view: ArtifactView) => void;
  /**
   * Set it while the source is still arriving. The source shows until it is done.
   * @default false
   */
  streaming?: boolean;
  /**
   * Lets an HTML preview run its scripts. See `ArtifactFrame`.
   * @default false
   */
  allowScripts?: boolean;
  /** Your highlighter for the source. */
  highlight?: CodeHighlighter;
  /** Called by the close button. Inside `ArtifactLayout` it closes the panel without it. */
  onClose?: () => void;
  /** More buttons for the header, such as publish. */
  actions?: ReactNode;
  /** Replaces the built-in texts. */
  labels?: Partial<ArtifactLabels>;
}

/** A document, a piece of code or a page that was made for someone, with its versions. */
function Artifact({
  title,
  content,
  versions,
  version: versionProp,
  onVersionChange,
  language,
  filename,
  preview,
  view: viewProp,
  defaultView,
  onViewChange,
  streaming = false,
  allowScripts = false,
  highlight,
  onClose,
  actions,
  labels: own,
  className,
  ...props
}: ArtifactProps) {
  const labels = useLabels('artifact', defaultLabels, own);
  const locale = useLocale();
  const shell = use(ArtifactContext);
  const titleId = useId();
  const body = useRef<HTMLDivElement>(null);
  const list = versions?.length ? versions : [{ id: '', content }];
  const newest = list.at(-1)!;
  // Nothing picked means the newest, so a version that arrives is shown at once.
  const [picked, setPicked] = useState<string | null>(null);
  const wanted = list.findIndex((item) => item.id === (versionProp ?? picked ?? newest.id));
  // The one somebody was on may be gone. Then it is the newest again, not the oldest.
  const at = wanted === -1 ? list.length - 1 : wanted;
  const shown = list[at]!;
  const source = shown.content ?? '';
  const writing = streaming && at === list.length - 1;

  const render =
    preview ?? (language === 'html' ? (html: string) => <ArtifactFrame html={html} title={title} allowScripts={allowScripts} /> : undefined);
  const [view, setView] = useControllableState<ArtifactView | null>({
    value: viewProp,
    defaultValue: defaultView ?? null,
    onChange: (next) => next && onViewChange?.(next),
  });
  // Half a page is not worth previewing: the source shows while it is written, unless asked otherwise.
  const visible: ArtifactView = !render ? 'code' : (view ?? (writing ? 'code' : 'preview'));

  useEffect(() => {
    prepareAnnouncer();
  }, []);
  const wasStreaming = useRef(false);
  useEffect(() => {
    if (streaming !== wasStreaming.current) announce(streaming ? labels.writing : labels.written);
    wasStreaming.current = streaming;
  }, [streaming, labels]);

  /** The side the next version comes in from, until it has. */
  const step = useRef(0);
  useLayoutEffect(() => {
    const direction = step.current;
    step.current = 0;
    const element = body.current;
    if (!direction || !element) return;
    const sign = direction * (element.matches(':dir(rtl)') ? -1 : 1);
    motion(element, { opacity: [0, 1] }, { duration: 160 });
    motion(element, { translate: [`${sign * 1.5}rem 0`, '0 0'] }, { spring: 'move' });
  }, [at]);

  // While it is written, the newest line stays in view, unless someone scrolled up to read.
  const follow = useRef(true);
  useEffect(() => {
    const element = body.current;
    if (writing && visible === 'code' && follow.current && element) element.scrollTop = element.scrollHeight;
  }, [source, writing, visible]);

  const move = (by: 1 | -1, pointer: boolean): void => {
    const next = list[at + by];
    if (!next) return;
    step.current = pointer ? by : 0;
    setPicked(by > 0 && at + by === list.length - 1 ? null : next.id);
    onVersionChange?.(next.id);
    announce(fillLabel(locale, labels.version, { number: at + by + 1, total: list.length }));
  };

  const name =
    filename ??
    `${title.toLocaleLowerCase(locale).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'artifact'}.${EXTENSIONS[language ?? ''] ?? 'txt'}`;
  const close = onClose ?? shell?.close;
  const heading = <span className="block truncate">{title}</span>;

  return (
    <section
      data-slot="artifact"
      aria-labelledby={titleId}
      className={cn(
        '@container flex h-full min-h-0 w-full min-w-0 flex-col gap-(--cut,2px) overflow-clip rounded-xl bg-background text-sm text-card-foreground',
        className,
      )}
      {...props}
    >
      <header data-slot="artifact-header" className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border border-transparent bg-card py-2 ps-4 pe-2">
        <div className="min-w-0 flex-[1_1_9rem]">
          {shell?.modal ? (
            <DialogTitle id={titleId} className="text-sm leading-5 tracking-normal">
              {heading}
            </DialogTitle>
          ) : (
            <h2 id={titleId} className="m-0 text-sm leading-5 font-semibold">
              {heading}
            </h2>
          )}
          <p className="m-0 flex min-h-5 items-center gap-1.5 text-xs text-muted-foreground">
            {writing ? (
              <>
                <Spinner label="" className="size-3" />
                {labels.writing}
              </>
            ) : list.length > 1 ? (
              <Swap value={at}>{fillLabel(locale, labels.version, { number: at + 1, total: list.length })}</Swap>
            ) : (
              <span dir="ltr">{name}</span>
            )}
          </p>
        </div>
        {list.length > 1 ? (
          <span data-slot="artifact-versions" className="sn-cut-x">
            <Button variant="secondary" size="icon-sm" aria-label={labels.previous} disabled={at === 0} focusableWhenDisabled onClick={(event) => move(-1, event.detail > 0)}>
              <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
            </Button>
            <Button variant="secondary" size="icon-sm" aria-label={labels.next} disabled={at === list.length - 1} focusableWhenDisabled onClick={(event) => move(1, event.detail > 0)}>
              <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
            </Button>
          </span>
        ) : null}
        {render ? (
          <SegmentedControl size="sm" aria-label={labels.view} value={visible} onValueChange={(next) => setView(next as ArtifactView)}>
            <SegmentedControlItem value="preview">{labels.preview}</SegmentedControlItem>
            <SegmentedControlItem value="code">{labels.code}</SegmentedControlItem>
          </SegmentedControl>
        ) : null}
        <span className="ms-auto flex items-center">
          {actions}
          <CopyButton value={source} variant="ghost" size="icon-sm" disabled={!source} />
          <Button variant="ghost" size="icon-sm" aria-label={labels.download} disabled={!source || writing} focusableWhenDisabled onClick={() => download(name, source)}>
            <DownloadIcon aria-hidden="true" />
          </Button>
          {close ? (
            <Button variant="ghost" size="icon-sm" aria-label={labels.close} onClick={close}>
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </span>
      </header>
      <div
        ref={body}
        data-slot="artifact-body"
        data-view={visible}
        role="region"
        // With the title in front, so that two on a page are not both called “Code”.
        aria-label={fillLabel(locale, labels.body, { title, view: visible === 'code' ? labels.code : labels.preview })}
        tabIndex={0}
        onScroll={(event) => {
          const box = event.currentTarget;
          follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
        }}
        className="sn-focus-inset min-h-0 flex-1 overflow-auto overscroll-contain bg-card"
      >
        {!source ? (
          <p className="m-0 px-4 py-8 text-center text-muted-foreground">{writing ? '' : labels.empty}</p>
        ) : (
          // Each view fades in over the last, and the source keeps its own place.
          <div key={visible} className="h-full transition-opacity duration-150 starting:opacity-0">
            {visible === 'preview' && render ? (
              render(source)
            ) : (
              <CodeBlock
                code={source}
                language={undefined}
                highlight={highlight ? (code) => highlight(code, language) : undefined}
                showLineNumbers
                copyable={false}
                streaming={writing}
                className="rounded-none border-0"
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export { Artifact };
