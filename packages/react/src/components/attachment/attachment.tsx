'use client';

import { AlertCircleIcon, FileArchiveIcon, FileAudioIcon, FileIcon, FileImageIcon, FileTextIcon, FileVideoIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { createContext, use, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../dialog/dialog.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({
  remove: 'Remove {name}',
  retry: 'Upload {name} again',
  preview: 'Preview {name}',
  uploading: 'Uploading {name}',
  processing: 'Processing',
  processingFile: 'Processing {name}',
  uploaded: '{name} uploaded',
  failed: 'Upload failed',
});

export type AttachmentLabels = typeof defaultLabels;
export type AttachmentState = 'idle' | 'uploading' | 'processing' | 'error' | 'done';
export type AttachmentOrientation = 'horizontal' | 'vertical';

const AttachmentContext = createContext<{ orientation: AttachmentOrientation; state: AttachmentState }>({
  orientation: 'horizontal',
  state: 'idle',
});

/** Files side by side. A new one grows in, and the others close the gap when one goes. */
function AttachmentGroup({ className, ref, ...props }: ComponentProps<'div'>) {
  const list = useListMotion<HTMLDivElement>();
  // It has to keep its identity: a new ref on each render would start watching
  // again, and miss the very change that rendered it.
  const both = useMemo(() => mergeRefs(list, ref), [list, ref]);
  return (
    <div
      ref={both}
      data-slot="attachment-group"
      className={cn('relative flex min-w-0 flex-wrap items-stretch gap-2', className)}
      {...props}
    />
  );
}

export interface AttachmentProps extends ComponentProps<'div'> {
  /**
   * Where the file is on its way. `error` draws a red edge.
   * @default 'idle'
   */
  state?: AttachmentState;
  /** Percent sent, 0 to 100. Leave it out while you do not know. */
  progress?: number;
  /**
   * `vertical` is a square tile, for pictures.
   * @default 'horizontal'
   */
  orientation?: AttachmentOrientation;
  /** Names the progress bar for screen readers. */
  progressLabel?: string;
}

/** One file, with its picture or icon, its name and what can be done with it. */
function Attachment({ state = 'idle', progress, orientation = 'horizontal', progressLabel, className, children, ...props }: AttachmentProps) {
  const labels = useLabels('attachment', defaultLabels);
  const locale = useLocale();
  const busy = state === 'uploading' || state === 'processing';
  const known = state === 'uploading' && progress !== undefined;
  const share = Math.min(100, Math.max(0, progress ?? 0)) / 100;
  return (
    <AttachmentContext value={{ orientation, state }}>
      <div
        data-slot="attachment"
        data-state={state}
        data-orientation={orientation}
        className={cn(
          'group/attachment sn-focus relative isolate flex min-w-0 border border-transparent bg-card text-card-foreground transition-[border-color] duration-150',
          orientation === 'horizontal'
            ? 'w-64 max-w-full items-center gap-2.5 rounded-xl p-1.5 has-[>[data-slot=attachment-actions]]:pe-1'
            : 'size-20 shrink-0 rounded-xl',
          state === 'error' && 'border-destructive-edge',
          className,
        )}
        {...props}
      >
        {children}
        {busy || state === 'done' ? (
          // The bar stays after the upload so that it can fade away.
          <span
            role={busy ? 'progressbar' : undefined}
            aria-hidden={busy ? undefined : true}
            aria-label={busy ? (progressLabel ?? fillLabel(locale, labels.uploading, { name: '' })) : undefined}
            aria-valuemin={busy ? 0 : undefined}
            aria-valuemax={busy ? 100 : undefined}
            aria-valuenow={known ? Math.round(share * 100) : undefined}
            data-slot="attachment-progress"
            className={cn(
              'pointer-events-none absolute inset-x-2 bottom-0.5 z-1 h-0.5 overflow-clip rounded-full bg-secondary transition-opacity delay-200 duration-300',
              state === 'done' && 'opacity-0',
              orientation === 'vertical' && 'bottom-1.5',
            )}
          >
            <span
              className={cn(
                'block h-full rounded-full bg-primary transition-[scale] duration-200 ease-snap ltr:origin-left rtl:origin-right forced-colors:bg-[Highlight] motion-reduce:transition-none',
                // Unknown progress fills a third and breathes: something is happening.
                !known && state !== 'done' && 'motion-safe:animate-pulse',
              )}
              // Always the same bar at another length, so it travels from one state to the next.
              style={{ scale: `${state === 'done' ? 1 : known ? share : 1 / 3} 1` }}
            />
          </span>
        ) : null}
      </div>
    </AttachmentContext>
  );
}

/** The picture or the icon. */
function AttachmentMedia({ className, ...props }: ComponentProps<'div'>) {
  const { orientation, state } = use(AttachmentContext);
  return (
    <div
      data-slot="attachment-media"
      className={cn(
        'relative grid shrink-0 place-items-center overflow-clip bg-muted text-muted-foreground [&_img]:size-full [&_img]:object-cover [&_svg]:size-4',
        orientation === 'horizontal' ? 'size-10 rounded-lg' : 'size-full rounded-[inherit]',
        state === 'error' && 'bg-destructive text-destructive-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** Holds the name and the line under it. In a tile it is for screen readers only. */
function AttachmentContent({ className, ...props }: ComponentProps<'div'>) {
  const { orientation } = use(AttachmentContext);
  return (
    <div
      data-slot="attachment-content"
      className={cn('min-w-0 flex-1 text-sm leading-5', orientation === 'vertical' && 'sr-only', className)}
      {...props}
    />
  );
}

/** The file name. */
function AttachmentTitle({ className, ...props }: ComponentProps<'span'>) {
  return <span data-slot="attachment-title" dir="auto" className={cn('block truncate font-medium [text-align:-webkit-match-parent] supports-[text-align:match-parent]:[text-align:match-parent]', className)} {...props} />;
}

/** Size, progress or what went wrong. */
function AttachmentDescription({ className, ...props }: ComponentProps<'span'>) {
  const { state } = use(AttachmentContext);
  return (
    <span
      data-slot="attachment-description"
      className={cn(
        'block truncate text-xs leading-4 text-muted-foreground',
        state === 'error' && 'whitespace-normal text-destructive-ink',
        className,
      )}
      {...props}
    />
  );
}

/** Buttons at the end of the file, or in the corner of a tile. */
function AttachmentActions({ className, ...props }: ComponentProps<'div'>) {
  const { orientation } = use(AttachmentContext);
  return (
    <div
      data-slot="attachment-actions"
      className={cn('flex shrink-0 items-center', orientation === 'vertical' && 'absolute inset-e-1 top-1 z-1 gap-0.5', className)}
      {...props}
    />
  );
}

export interface AttachmentActionProps extends Omit<ButtonProps, 'aria-label'> {
  /** What the button does, with the file name. It is the accessible name. */
  label: string;
}

/** A small icon button for one file. */
function AttachmentAction({ label, className, ...props }: AttachmentActionProps) {
  const { orientation } = use(AttachmentContext);
  return (
    <Button
      data-slot="attachment-action"
      variant={orientation === 'vertical' ? 'secondary' : 'ghost'}
      size="icon-xs"
      aria-label={label}
      className={cn(orientation === 'vertical' && 'rounded-md', className)}
      {...props}
    />
  );
}

export interface AttachmentPreviewProps {
  /** The address of the picture. */
  src: string;
  /** The file name. */
  name: string;
  /** Replaces the built-in texts. */
  labels?: Partial<AttachmentLabels>;
}

/** A thumbnail that opens the whole picture. Put it inside `AttachmentMedia`. */
function AttachmentPreview({ src, name, labels: own }: AttachmentPreviewProps) {
  const labels = useLabels('attachment', defaultLabels, own);
  const locale = useLocale();
  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            type="button"
            data-slot="attachment-preview"
            aria-label={fillLabel(locale, labels.preview, { name })}
            className="sn-focus-inset size-full cursor-zoom-in rounded-[inherit]"
          >
            <img src={src} alt="" />
          </button>
        }
      />
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="truncate">{name}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 overflow-auto px-6 pb-6">
          <img src={src} alt={name} className="mx-auto max-h-[70dvh] max-w-full rounded-lg object-contain" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function iconFor(type: string): ReactNode {
  if (type.startsWith('image/')) return <FileImageIcon aria-hidden="true" />;
  if (type.startsWith('video/')) return <FileVideoIcon aria-hidden="true" />;
  if (type.startsWith('audio/')) return <FileAudioIcon aria-hidden="true" />;
  if (/zip|compressed|tar/.test(type)) return <FileArchiveIcon aria-hidden="true" />;
  if (type.startsWith('text/') || type === 'application/pdf') return <FileTextIcon aria-hidden="true" />;
  return <FileIcon aria-hidden="true" />;
}

/** 1 kB is 1000 bytes, as file managers count. */
function formatSize(bytes: number, locale: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  const power = Math.min(units.length - 1, bytes > 0 ? Math.floor(Math.log10(bytes) / 3) : 0);
  return numberFormat(locale, {
    style: 'unit',
    unit: units[power],
    unitDisplay: 'short',
    maximumFractionDigits: power > 1 ? 1 : 0,
  }).format(bytes / 1000 ** power);
}

/** An address for a picture that only exists in the browser, freed again afterwards. */
function useObjectUrl(file: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!file?.type.startsWith('image/')) return;
    const next = URL.createObjectURL(file);
    setUrl(next); // oxlint-disable-line react/set-state-in-effect - the address exists only while the effect does
    return () => {
      setUrl(undefined);
      URL.revokeObjectURL(next);
    };
  }, [file]);
  return url;
}

export interface AttachmentFileProps extends Omit<AttachmentProps, 'children'> {
  /** A file the person picked. Gives the name, size, type and a thumbnail. */
  file?: File;
  /** The file name, when you have no `File`. */
  name?: string;
  /** Size in bytes. */
  size?: number;
  /** The media type, such as `application/pdf`. */
  mediaType?: string;
  /** Where the picture can be seen, for images. */
  url?: string;
  /** What went wrong, for `state="error"`. */
  error?: string;
  /** Adds a remove button. */
  onRemove?: () => void;
  /** Adds a retry button to a failed upload. */
  onRetry?: () => void;
  /** Replaces the built-in texts. */
  labels?: Partial<AttachmentLabels>;
}

/** Moves focus to the neighbour before this file goes away. */
function handOverFocus(button: HTMLElement): void {
  const item = button.closest('[data-slot=attachment]');
  const items = [...(item?.parentElement?.querySelectorAll<HTMLElement>('[data-slot=attachment]:not([data-ghost])') ?? [])];
  const at = item ? items.indexOf(item as HTMLElement) : -1;
  const next = items[at + 1] ?? items[at - 1];
  const target =
    next?.querySelector<HTMLElement>('[data-remove]') ??
    button.closest('form')?.querySelector<HTMLElement>('textarea, input:not([type=file])') ??
    item?.parentElement;
  if (target === item?.parentElement) target?.setAttribute('tabindex', '-1');
  target?.focus({ preventScroll: true });
}

/** Retry goes away once the upload starts again, so focus moves first. */
function holdFocus(button: HTMLElement, name: string): void {
  const remove = button.parentElement?.querySelector<HTMLElement>('[data-remove]');
  if (remove) return remove.focus();
  const tile = button.closest<HTMLElement>('[data-slot=attachment]');
  if (!tile) return;
  // Only focusable for as long as it holds the focus.
  const given = { tabindex: '-1', role: 'group', 'aria-label': name };
  Object.entries(given).forEach(([key, value]) => tile.setAttribute(key, value));
  tile.addEventListener('blur', () => Object.keys(given).forEach((key) => tile.removeAttribute(key)), { once: true });
  tile.focus({ preventScroll: true });
}

/** A whole tile from a file: the common case in one line. */
function AttachmentFile({
  file,
  name = file?.name ?? '',
  size = file?.size,
  mediaType = file?.type ?? '',
  url,
  state = 'idle',
  progress,
  error,
  orientation,
  onRemove,
  onRetry,
  labels: own,
  ...props
}: AttachmentFileProps) {
  const labels = useLabels('attachment', defaultLabels, own);
  const locale = useLocale();
  const local = useObjectUrl(url ? undefined : file);
  const image = mediaType.startsWith('image/') ? (url ?? local) : undefined;
  const shape = orientation ?? (mediaType.startsWith('image/') ? 'vertical' : 'horizontal');
  const was = useRef(state);
  const fill = (label: AttachmentLabels['remove']): string => fillLabel(locale, label, { name });

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const previous = was.current;
    was.current = state;
    if (previous === state) return;
    if (state === 'done') announce(fillLabel(locale, labels.uploaded, { name }));
    if (state === 'error') announce(`${name}: ${error ?? labels.failed}`, 'assertive');
  }, [state, name, error, labels, locale]);

  const detail =
    state === 'error'
      ? (error ?? labels.failed)
      : state === 'processing'
        ? labels.processing
        : [
            size === undefined ? '' : formatSize(size, locale),
            state === 'uploading' && progress !== undefined
              ? numberFormat(locale, { style: 'percent' }).format(progress / 100)
              : '',
          ]
            .filter(Boolean)
            .join(' · ');

  return (
    <Attachment
      state={state}
      progress={progress}
      orientation={shape}
      progressLabel={fill(state === 'processing' ? labels.processingFile : labels.uploading)}
      title={shape === 'vertical' ? [name, detail].filter(Boolean).join('. ') : undefined}
      {...props}
    >
      <AttachmentMedia>
        {state === 'error' && shape === 'vertical' ? (
          <AlertCircleIcon aria-hidden="true" />
        ) : image ? (
          <AttachmentPreview src={image} name={name} labels={own} />
        ) : (
          iconFor(mediaType)
        )}
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle title={name}>{name}</AttachmentTitle>
        <AttachmentDescription>
          {/* On a right to left page “84 kB” would otherwise read “kB 84”. */}
          <bdi>{detail}</bdi>
        </AttachmentDescription>
      </AttachmentContent>
      {onRemove || (onRetry && state === 'error') ? (
        <AttachmentActions>
          {onRetry && state === 'error' ? (
            <AttachmentAction
              label={fill(labels.retry)}
              onClick={(event) => {
                holdFocus(event.currentTarget as HTMLElement, name);
                onRetry();
              }}
            >
              <RotateCcwIcon aria-hidden="true" />
            </AttachmentAction>
          ) : null}
          {onRemove ? (
            <AttachmentAction
              data-remove=""
              label={fill(labels.remove)}
              onClick={(event) => {
                handOverFocus(event.currentTarget as HTMLElement);
                onRemove();
              }}
            >
              <XIcon aria-hidden="true" />
            </AttachmentAction>
          ) : null}
        </AttachmentActions>
      ) : null}
    </Attachment>
  );
}

export {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFile,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentPreview,
  AttachmentTitle,
};
