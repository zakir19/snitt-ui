'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { useRender } from '@base-ui/react/use-render';
import { CircleAlertIcon, FileAudioIcon, FileIcon, FileTextIcon, FileVideoIcon, ImageIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { createContext, use, useCallback, useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent, type ComponentProps, type DragEvent, type ReactElement, type ReactNode, type RefObject, useMemo } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { listFormat, numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { StatusIcon } from '../status-icon/status-icon.tsx';

export type FileUploadStatus = 'ready' | 'queued' | 'uploading' | 'done' | 'error';

export interface FileUploadEntry {
  /** Stable for as long as the file is in the list. */
  id: string;
  file: File;
  status: FileUploadStatus;
  /** From 0 to 1. */
  progress: number;
  /** Why the upload failed. */
  error?: string;
}

export interface FileRejection {
  file: File;
  reason: 'type' | 'size' | 'count' | 'duplicate';
  /** Which file it was and why it was not added. */
  message: string;
}

export interface FileUploadTools {
  /** Aborted when the file is removed or the component goes away. Pass it to `fetch`. */
  signal: AbortSignal;
  /** Report how far it has come, from 0 to 1. */
  onProgress: (fraction: number) => void;
}

const defaultLabels = defineLabels({
  browse: 'Browse files',
  dropFiles: 'Drop files here',
  dropFile: 'Drop a file here',
  drop: { one: 'Drop to add {count} file', other: 'Drop to add {count} files' },
  remove: 'Remove {name}',
  retry: 'Try {name} again',
  progress: 'Uploading {name}',
  waiting: 'Waiting · {size}',
  uploading: 'Uploading {percent}',
  uploaded: '{name} uploaded',
  failed: '{name} did not upload. {why}',
  genericError: 'Check your connection and try again.',
  removed: '{name} removed',
  added: '{name} added',
  addedMany: { one: '{count} file added', other: '{count} files added' },
  tooLarge: '{name} is {size}. The limit is {limit}.',
  tooSmall: '{name} is {size}. It has to be at least {limit}.',
  wrongType: '{name} cannot be used here. Choose {types}.',
  tooMany: { other: '{name} was not added. You can add {count} at most.' },
  duplicate: '{name} is already in the list.',
  images: 'images',
  videos: 'videos',
  audio: 'audio files',
  dismiss: 'Dismiss',
  files: 'Files',
});

export type FileUploadLabels = typeof defaultLabels;

interface UploadContextValue {
  entries: FileUploadEntry[];
  rejections: FileRejection[];
  dismiss: () => void;
  add: (files: File[], point?: { x: number; y: number }) => void;
  remove: (entry: FileUploadEntry) => void;
  retry: (entry: FileUploadEntry) => void;
  open: () => void;
  drag: Drag | null;
  setDrag: (drag: Drag | null) => void;
  drop: RefObject<Drop | null>;
  disabled: boolean;
  multiple: boolean;
  directory: boolean;
  labels: FileUploadLabels;
}

/** Files held over the drop area. `over` turns false when they are taken away again. */
interface Drag {
  count: number;
  over: boolean;
}

/** Where files were let go. `offset` is how far the first new row has to travel. */
interface Drop {
  x: number;
  y: number;
  time: number;
  files: Set<File>;
  offset?: { x: number; y: number };
}

const UploadContext = createContext<UploadContextValue | null>(null);
const ItemContext = createContext<FileUploadEntry | null>(null);

function useUpload(): UploadContextValue {
  const context = use(UploadContext);
  if (!context) throw new Error('FileUpload parts have to be inside a FileUpload.');
  return context;
}

function useEntry(): FileUploadEntry {
  const entry = use(ItemContext);
  if (!entry) throw new Error('This part has to be inside a FileUploadItem.');
  return entry;
}

const ids = new WeakMap<File, string>();
let count = 0;
function idOf(file: File): string {
  let id = ids.get(file);
  if (!id) ids.set(file, (id = `file-${++count}`));
  return id;
}

/** `2400000` as `2.4 MB`, in the person's own number format. */
function formatFileSize(bytes: number, locale: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  const step = bytes < 1000 ? 0 : Math.min(3, Math.floor(Math.log10(bytes) / 3));
  const value = bytes / 1000 ** step;
  return numberFormat(locale, {
    style: 'unit',
    unit: units[step],
    unitDisplay: step === 0 ? 'long' : 'short',
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}

function accepts(file: File, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

/** `image/png,.pdf` as `PNG or PDF`. */
function describeAccept(accept: string, locale: string, labels: FileUploadLabels): string {
  const words = accept
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .map((rule) => {
      if (rule === 'image/*') return labels.images;
      if (rule === 'video/*') return labels.videos;
      if (rule === 'audio/*') return labels.audio;
      return (rule.split('/').pop() ?? rule).replace(/^\./, '').split('+')[0]!.toUpperCase();
    });
  return listFormat(locale, { type: 'disjunction' }).format([...new Set(words)]);
}

/** Every file in a dropped folder, however deep. */
async function filesIn(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    return new Promise((resolve) => (entry as FileSystemFileEntry).file((file) => resolve([file]), () => resolve([])));
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const all: FileSystemEntry[] = [];
  // Readers hand out a folder in batches, and an empty batch is the end.
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve) => reader.readEntries(resolve, () => resolve([])));
    if (!batch.length) break;
    all.push(...batch);
  }
  return (await Promise.all(all.map(filesIn))).flat().filter((file) => !file.name.startsWith('.'));
}

export interface FileUploadProps extends Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'onError'> {
  /** The files, when you own them. */
  value?: File[];
  /**
   * The files at the start.
   * @default []
   */
  defaultValue?: File[];
  /** Called with every file after some are added or removed. */
  onValueChange?: (files: File[]) => void;
  /**
   * Sends one file. Resolve when it has arrived, reject with an `Error` whose
   * message says how to fix it. Without it the files wait for your form.
   */
  upload?: (file: File, tools: FileUploadTools) => Promise<unknown>;
  /** Called when a file has arrived, with what `upload` resolved to. */
  onUploaded?: (file: File, result: unknown) => void;
  /**
   * How many files are sent at the same time.
   * @default 3
   */
  concurrency?: number;
  /** Which files can be chosen, as for a file input: `image/*,.pdf`. */
  accept?: string;
  /**
   * Lets several files be added. Without it a new file replaces the old one.
   * @default false
   */
  multiple?: boolean;
  /**
   * Lets the browse button choose a whole folder. Dropped folders are always read.
   * @default false
   */
  directory?: boolean;
  /** The largest file, in bytes. */
  maxSize?: number;
  /** The smallest file, in bytes. */
  minSize?: number;
  /** The most files there can be. */
  maxFiles?: number;
  /** Called with the files that were not added, and why. */
  onReject?: (rejections: FileRejection[]) => void;
  /** Sends the files with a form under this name. A `Field` around it can name it instead. */
  name?: string;
  /**
   * Stops files being added.
   * @default false
   */
  disabled?: boolean;
  /**
   * Stops a form from being sent without a file.
   * @default false
   */
  required?: boolean;
  /** Your translations of the built-in texts. */
  labels?: Partial<FileUploadLabels>;
}

interface Task {
  status: FileUploadStatus;
  progress: number;
  error?: string;
}

const noFiles: File[] = [];

/** Holds the files, checks them and sends them. Parts inside show them. */
function FileUpload({
  value,
  defaultValue = noFiles,
  onValueChange,
  upload,
  onUploaded,
  concurrency = 3,
  accept,
  multiple = false,
  directory = false,
  maxSize,
  minSize,
  maxFiles,
  onReject,
  name,
  disabled = false,
  required,
  labels,
  className,
  children,
  onPaste,
  ...props
}: FileUploadProps) {
  const text = useLabels('file-upload', defaultLabels, labels);
  const locale = useLocale();
  const [files, setFiles] = useControllableState<File[]>({ value, defaultValue, onChange: onValueChange });
  const [tasks, setTasks] = useState<ReadonlyMap<File, Task>>(new Map());
  const [rejections, setRejections] = useState<FileRejection[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const running = useRef(new Map<File, AbortController>());
  const drop = useRef<Drop | null>(null);
  const latest = useRef({ files, upload, onUploaded, text, locale });
  useLayoutEffect(() => {
    latest.current = { files, upload, onUploaded, text, locale };
  });

  // A `Field` label points at the hidden input. The group takes the same name, so the button is heard with it.
  useEffect(() => {
    const group = root.current;
    const label = input.current?.labels?.[0];
    if (!group || !label?.id || group.hasAttribute('aria-label') || group.hasAttribute('aria-labelledby')) return;
    group.setAttribute('aria-labelledby', label.id);
    return () => group.removeAttribute('aria-labelledby');
  }, []);

  useEffect(() => {
    prepareAnnouncer();
    const controllers = running.current;
    return () => {
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
    };
  }, []);

  const patch = useCallback((file: File, change: Partial<Task>): void => {
    setTasks((current) => new Map(current).set(file, { status: 'queued', progress: 0, ...current.get(file), ...change }));
  }, []);

  // Sends what is waiting, a few at a time. A file taken out of the list is abandoned.
  useEffect(() => {
    for (const [file, controller] of running.current) {
      if (files.includes(file)) continue;
      controller.abort();
      running.current.delete(file);
    }
    const send = latest.current.upload;
    if (!send) return;
    for (const file of files) {
      if (running.current.size >= concurrency) break;
      const status = tasks.get(file)?.status ?? 'queued';
      if (running.current.has(file) || status === 'done' || status === 'error') continue;
      const controller = new AbortController();
      running.current.set(file, controller);
      patch(file, { status: 'uploading', progress: 0, error: undefined });
      const live = (): boolean => !controller.signal.aborted;
      send(file, {
        signal: controller.signal,
        onProgress: (fraction) => {
          if (live()) patch(file, { progress: Math.min(1, Math.max(0, fraction)) });
        },
      }).then(
        (result) => {
          if (!live()) return;
          running.current.delete(file);
          patch(file, { status: 'done', progress: 1 });
          announce(fillLabel(latest.current.locale, latest.current.text.uploaded, { name: file.name }));
          latest.current.onUploaded?.(file, result);
        },
        (error: unknown) => {
          if (!live()) return;
          running.current.delete(file);
          const why = error instanceof Error && error.message ? error.message : latest.current.text.genericError;
          patch(file, { status: 'error', error: why });
          announce(fillLabel(latest.current.locale, latest.current.text.failed, { name: file.name, why }), 'assertive');
        },
      );
    }
  }, [files, tasks, concurrency, patch]);

  // The real input carries the same files, so an ordinary form post works.
  useEffect(() => {
    const field = input.current;
    if (!field || typeof DataTransfer === 'undefined') return;
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    field.files = transfer.files;
  }, [files]);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const reset = (): void => {
      setFiles(defaultValue);
      setRejections([]);
    };
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [defaultValue, setFiles]);

  const add = (incoming: File[], point?: { x: number; y: number }): void => {
    if (disabled || !incoming.length) return;
    const refused: FileRejection[] = [];
    const taken: File[] = [];
    const current = multiple ? latest.current.files : noFiles;
    const limit = multiple ? (maxFiles ?? Infinity) : 1;
    const size = (bytes: number): string => formatFileSize(bytes, locale);
    for (const file of incoming) {
      const refuse = (reason: FileRejection['reason'], message: string): void => {
        refused.push({ file, reason, message });
      };
      if (accept && !accepts(file, accept)) refuse('type', fillLabel(locale, text.wrongType, { name: file.name, types: describeAccept(accept, locale, text) }));
      else if (maxSize !== undefined && file.size > maxSize) refuse('size', fillLabel(locale, text.tooLarge, { name: file.name, size: size(file.size), limit: size(maxSize) }));
      else if (minSize !== undefined && file.size < minSize) refuse('size', fillLabel(locale, text.tooSmall, { name: file.name, size: size(file.size), limit: size(minSize) }));
      else if ([...current, ...taken].some((other) => other.name === file.name && other.size === file.size && other.lastModified === file.lastModified))
        refuse('duplicate', fillLabel(locale, text.duplicate, { name: file.name }));
      else if (current.length + taken.length >= limit) refuse('count', fillLabel(locale, text.tooMany, { name: file.name, count: limit }));
      else taken.push(file);
    }
    setRejections(refused);
    if (refused.length) {
      onReject?.(refused);
      announce(refused.map((item) => item.message).join(' '), 'assertive');
    } else if (taken.length) {
      announce(
        taken.length === 1
          ? fillLabel(locale, text.added, { name: taken[0]!.name })
          : fillLabel(locale, text.addedMany, { count: taken.length }),
      );
    }
    if (!taken.length) return;
    drop.current = point ? { ...point, time: performance.now(), files: new Set(taken) } : null;
    const next = [...current, ...taken];
    latest.current.files = next;
    setFiles(next);
  };

  const forget = (file: File): void => {
    setTasks((map) => {
      if (!map.has(file)) return map;
      const next = new Map(map);
      next.delete(file);
      return next;
    });
  };

  const remove = (entry: FileUploadEntry): void => {
    // Focus moves to the neighbour before the row goes, so it never falls to the top of the page.
    const rows = [...(root.current?.querySelectorAll<HTMLElement>('[data-slot=file-upload-item]:not([data-ghost])') ?? [])];
    const row = rows.findIndex((element) => element.dataset.file === entry.id);
    const holds = rows[row]?.contains(document.activeElement);
    if (holds) {
      const neighbour = rows[row + 1] ?? rows[row - 1];
      const target =
        neighbour?.querySelector<HTMLElement>('[data-slot=file-upload-remove]') ??
        root.current?.querySelector<HTMLElement>('[data-slot=file-upload-trigger]');
      target?.focus();
    }
    forget(entry.file);
    setFiles(latest.current.files.filter((file) => file !== entry.file));
    announce(fillLabel(locale, text.removed, { name: entry.file.name }));
  };

  const retry = (entry: FileUploadEntry): void => {
    // The retry button leaves with the error, so focus goes to the one that stays.
    const row = root.current?.querySelector<HTMLElement>(`[data-file="${entry.id}"]`);
    row?.querySelector<HTMLElement>('[data-slot=file-upload-remove]')?.focus();
    patch(entry.file, { status: 'queued', progress: 0, error: undefined });
  };

  const entries = files.map((file): FileUploadEntry => ({
    id: idOf(file),
    file,
    ...(tasks.get(file) ?? { status: upload ? 'queued' : 'ready', progress: 0 }),
  }));

  const paste = (event: ClipboardEvent<HTMLDivElement>): void => {
    onPaste?.(event);
    const pasted = [...event.clipboardData.files];
    if (event.defaultPrevented || !pasted.length) return;
    event.preventDefault();
    add(pasted);
  };

  return (
    <UploadContext
      value={{
        entries,
        rejections,
        dismiss: () => setRejections([]),
        add,
        remove,
        retry,
        open: () => input.current?.click(),
        drag,
        setDrag,
        drop,
        disabled,
        multiple,
        directory,
        labels: text,
      }}
    >
      <div
        ref={root}
        role="group"
        data-slot="file-upload"
        data-disabled={disabled || undefined}
        onPaste={paste}
        className={cn('relative grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-2', className)}
        {...props}
      >
        {children}
        <FieldPrimitive.Control
          ref={input}
          disabled={disabled}
          required={required && !files.length}
          render={({ value: _value, defaultValue: _default, ...own }: ComponentProps<'input'>) => (
            <input
              {...own}
              name={own.name ?? name}
              type="file"
              data-slot="file-upload-input"
              tabIndex={-1}
              aria-hidden="true"
              accept={accept}
              multiple={multiple || directory}
              {...(directory ? { webkitdirectory: '' } : null)}
              className="sr-only"
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => {
                const chosen = [...(event.target.files ?? [])];
                // Emptied first, so choosing the same file again is still a change.
                event.target.value = '';
                add(chosen);
              }}
            />
          )}
        />
      </div>
    </UploadContext>
  );
}

export interface FileUploadDropzoneProps extends ComponentProps<'div'> {}

/**
 * Where files can be dropped. A click on it browses too, but the button inside
 * it is what the keyboard uses.
 */
function FileUploadDropzone({ className, children, onClick, onDragEnter, onDragOver, onDragLeave, onDrop, ...props }: FileUploadDropzoneProps) {
  const { add, open, drag, setDrag, disabled, multiple } = useUpload();
  const carries = (event: DragEvent): boolean => !disabled && event.dataTransfer.types.includes('Files');

  const over = (event: DragEvent<HTMLDivElement>): void => {
    if (!carries(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    const files = [...event.dataTransfer.items].filter((item) => item.kind === 'file').length;
    const held = multiple ? Math.max(1, files) : 1;
    if (!drag?.over || drag.count !== held) setDrag({ count: held, over: true });
  };

  const dropped = async (event: DragEvent<HTMLDivElement>): Promise<void> => {
    onDrop?.(event);
    // Gone at once: the new row takes the slot’s place.
    setDrag(null);
    if (event.defaultPrevented || !carries(event)) return;
    event.preventDefault();
    const point = { x: event.clientX, y: event.clientY };
    // Entries have to be taken now: the list is emptied when the event is over.
    const entries = [...event.dataTransfer.items].map((item) => item.webkitGetAsEntry?.() ?? null);
    const plain = [...event.dataTransfer.files];
    const folders = entries.some((entry) => entry?.isDirectory);
    add(folders ? (await Promise.all(entries.map((entry) => (entry ? filesIn(entry) : [])))).flat() : plain, point);
  };

  return (
    <div
      data-slot="file-upload-dropzone"
      data-dragging={drag?.over || undefined}
      data-disabled={disabled || undefined}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || disabled || (event.target as HTMLElement).closest('button, a, input')) return;
        open();
      }}
      onDragEnter={(event) => {
        onDragEnter?.(event);
        over(event);
      }}
      onDragOver={(event) => {
        onDragOver?.(event);
        over(event);
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event);
        if (drag && !event.currentTarget.contains(event.relatedTarget as Node | null)) setDrag({ ...drag, over: false });
      }}
      onDrop={(event) => void dropped(event)}
      className={cn(
        'group/dropzone relative grid cursor-pointer justify-items-center gap-2 rounded-xl border border-input bg-card px-4 py-6 text-center text-card-foreground',
        '[transition:border-color_120ms,background-color_120ms,scale_var(--spring-press)] motion-reduce:[transition:border-color_120ms,background-color_120ms]',
        'hover:bg-accent data-dragging:border-primary data-dragging:bg-primary data-dragging:text-primary-foreground data-dragging:[scale:1.01] motion-reduce:data-dragging:[scale:1]',
        'in-[[data-slot=file-upload]:has([data-invalid])]:border-destructive-edge',
        'data-disabled:cursor-not-allowed data-disabled:border-border data-disabled:bg-muted data-disabled:text-muted-foreground',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface FileUploadTriggerProps extends ButtonProps {}

/** The button that opens the file chooser. */
function FileUploadTrigger({ children, onClick, disabled, variant = 'outline', size = 'sm', ...props }: FileUploadTriggerProps) {
  const upload = useUpload();
  return (
    <Button
      data-slot="file-upload-trigger"
      variant={variant}
      size={size}
      disabled={disabled ?? upload.disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) upload.open();
      }}
      {...props}
    >
      {children ?? upload.labels.browse}
    </Button>
  );
}

export interface FileUploadListProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Draws one file. Leave it out for the ready-made row. */
  children?: (entry: FileUploadEntry) => ReactNode;
}

/** The chosen files, one block cut into rows. While files are dragged over, a slot opens where they will land. */
function FileUploadList({ className, children, ...props }: FileUploadListProps) {
  const { entries, drag, multiple, labels } = useUpload();
  const locale = useLocale();
  const list = useListMotion<HTMLUListElement>();
  const open = drag?.over ?? false;

  return (
    <div
      data-slot="file-upload-list"
      className={cn('grid min-w-0 empty:hidden [&:has(>ul:empty:only-child)]:hidden', className)}
      {...props}
    >
      <ul
        ref={list}
        aria-label={labels.files}
        data-open={open || undefined}
        className={cn('sn-cut-y relative isolate m-0 min-w-0 list-none p-0', open && '[&>li:last-child]:rounded-b-[var(--cut-radius,3px)]')}
      >
        {entries.map((entry) => (children ? children(entry) : <FileUploadRow key={entry.id} entry={entry} />))}
      </ul>
      {drag && (multiple || !entries.length) ? (
        <div
          aria-hidden="true"
          data-slot="file-upload-slot"
          data-open={open || undefined}
          className={cn(
            'grid grid-rows-[0fr] opacity-0 data-open:grid-rows-[1fr] data-open:opacity-100 data-open:starting:grid-rows-[0fr] data-open:starting:opacity-0',
            // Opens on the spring, closes faster.
            '[transition:grid-template-rows_150ms_var(--ease-snap),opacity_120ms] data-open:[transition:grid-template-rows_var(--spring-move),opacity_120ms]',
            'motion-reduce:[transition:opacity_120ms] motion-reduce:data-open:[transition:opacity_120ms]',
          )}
        >
          <div className="min-h-0 overflow-clip">
            <div className={cn(entries.length > 0 && 'pt-(--cut,2px)')}>
              <div
                className={cn(
                  'flex h-14 items-center justify-center rounded-lg border border-transparent bg-primary text-sm font-medium text-primary-foreground',
                  entries.length > 0 && 'rounded-t-[var(--cut-radius,3px)]',
                )}
              >
                {fillLabel(locale, labels.drop, { count: drag.count })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FileUploadRow({ entry }: { entry: FileUploadEntry }) {
  return (
    <FileUploadItem entry={entry}>
      <FileUploadPreview />
      <FileUploadName />
      <FileUploadRetry />
      <FileUploadRemove />
      <FileUploadProgress />
    </FileUploadItem>
  );
}

export interface FileUploadItemProps extends ComponentProps<'li'> {
  /** The file this row is for, as `FileUploadList` hands it to you. */
  entry: FileUploadEntry;
}

/** One file. A dropped one travels from where it was let go into its row. */
function FileUploadItem({ entry, className, children, ref, ...props }: FileUploadItemProps) {
  const { drop } = useUpload();
  const item = useRef<HTMLLIElement | null>(null);

  useLayoutEffect(() => {
    const node = item.current;
    const from = drop.current;
    if (!node || !from?.files.has(entry.file) || performance.now() - from.time > 1000) return;
    from.files.delete(entry.file);
    // Every row of one drop starts the same distance away, so they travel as one stack and never over each other.
    if (!from.offset) {
      const box = node.getBoundingClientRect();
      const within = (value: number, reach: number): number => Math.max(-reach, Math.min(reach, value));
      from.offset = {
        x: within(from.x - box.left - box.width / 2, box.width / 4),
        y: within(from.y - box.top - box.height / 2, 96),
      };
    }
    glideFrom(node, from.offset, { spring: 'move' });
  }, [drop, entry.file]);

  const bothRefs = useMemo(() => mergeRefs(item, ref), [ref]);
  return (
    <ItemContext value={entry}>
      <li
        ref={bothRefs}
        data-slot="file-upload-item"
        data-file={entry.id}
        data-status={entry.status}
        className={cn('relative z-1 flex min-h-14 min-w-0 items-center gap-3 overflow-clip rounded-lg border border-transparent bg-block py-[7px] ps-[7px] pe-[5px] data-ghost:z-0', className)}
        {...props}
      >
        {children}
      </li>
    </ItemContext>
  );
}

const iconFor = (type: string) => {
  if (type.startsWith('image/')) return ImageIcon;
  if (type.startsWith('video/')) return FileVideoIcon;
  if (type.startsWith('audio/')) return FileAudioIcon;
  if (type.startsWith('text/') || type === 'application/pdf') return FileTextIcon;
  return FileIcon;
};

export interface FileUploadPreviewProps extends ComponentProps<'span'> {}

/** A picture of an image, or an icon for the kind of file. */
function FileUploadPreview({ className, ...props }: FileUploadPreviewProps) {
  const { file } = useEntry();
  const image = useRef<HTMLImageElement>(null);
  const [broken, setBroken] = useState(false);
  const picture = file.type.startsWith('image/') && !broken;

  useEffect(() => {
    if (!picture || !image.current) return;
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, picture]);

  const Icon = iconFor(file.type);
  return (
    <span
      data-slot="file-upload-preview"
      className={cn('grid size-10 shrink-0 place-items-center overflow-clip rounded-md bg-secondary text-muted-foreground', className)}
      {...props}
    >
      {/* oxlint-disable-next-line react/static-components - one of a fixed set of icons, looked up */}
      {picture ? <img ref={image} alt="" onError={() => setBroken(true)} className="size-full object-cover" /> : <Icon aria-hidden="true" className="size-5" />}
    </span>
  );
}

export interface FileUploadNameProps extends ComponentProps<'span'> {}

/** The file’s name, with its size or what is happening to it underneath. */
function FileUploadName({ className, children, ...props }: FileUploadNameProps) {
  const { file, status, progress, error } = useEntry();
  const { labels } = useUpload();
  const locale = useLocale();
  const size = formatFileSize(file.size, locale);
  const percent = numberFormat(locale, { style: 'percent' }).format(progress);
  // The end of a name, with its extension, stays readable when the middle is cut.
  const tail = file.name.length > 12 ? file.name.slice(-8) : '';
  const head = file.name.slice(0, file.name.length - tail.length);
  return (
    <span data-slot="file-upload-name" className={cn('grid min-w-0 flex-1 gap-0.5 text-start', className)} {...props}>
      {children ?? (
        <>
          {/* Its own direction, or the two halves swap places right to left. */}
          <span dir="auto" className="flex min-w-0 text-sm leading-5 font-medium rtl:justify-end" title={file.name}>
            <span className="truncate whitespace-pre">{head}</span>
            <span className="shrink-0 whitespace-pre">{tail}</span>
          </span>
          {error ? (
            <span className="flex items-start gap-1.5 text-xs leading-4 text-destructive-ink">
              <StatusIcon status="error" className="size-4" />
              <span className="min-w-0 wrap-anywhere">{error}</span>
            </span>
          ) : (
            <span className="flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground tabular-nums">
              {status === 'uploading' || status === 'done' ? (
                <StatusIcon status={status === 'done' ? 'success' : 'pending'} className="size-3.5" />
              ) : null}
              {/* Isolated, so "31 bytes" keeps its order inside a right-to-left row. */}
              <bdi className="truncate">
                {status === 'uploading'
                  ? fillLabel(locale, labels.uploading, { percent })
                  : status === 'queued'
                    ? fillLabel(locale, labels.waiting, { size })
                    : size}
              </bdi>
            </span>
          )}
        </>
      )}
    </span>
  );
}

export interface FileUploadProgressProps extends ComponentProps<'span'> {}

/** A bar along the foot of the row. It closes when the file has arrived. */
function FileUploadProgress({ className, ...props }: FileUploadProgressProps) {
  const { file, status, progress } = useEntry();
  const { labels } = useUpload();
  const locale = useLocale();
  if (status === 'ready' || status === 'error') return null;
  const done = status === 'done';
  return (
    <span
      role={done ? undefined : 'progressbar'}
      aria-label={done ? undefined : fillLabel(locale, labels.progress, { name: file.name })}
      aria-valuemin={done ? undefined : 0}
      aria-valuemax={done ? undefined : 100}
      aria-valuenow={done ? undefined : Math.round(progress * 100)}
      aria-hidden={done || undefined}
      data-slot="file-upload-progress"
      className={cn(
        'absolute inset-x-0 bottom-0 h-1 origin-bottom bg-border [transition:scale_180ms_var(--ease-snap)_240ms,opacity_180ms_240ms] motion-reduce:[transition:opacity_180ms_240ms] forced-colors:border-b forced-colors:border-[CanvasText]',
        done && 'opacity-0 [scale:1_0]',
        className,
      )}
      {...props}
    >
      <span
        className="block h-full origin-left bg-foreground [transition:scale_200ms_linear] rtl:origin-right forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none"
        style={{ scale: `${progress} 1` }}
      />
    </span>
  );
}

export interface FileUploadRemoveProps extends ButtonProps {}

/** Takes the file out of the list and stops its upload. */
function FileUploadRemove({ children, onClick, className, ...props }: FileUploadRemoveProps) {
  const entry = useEntry();
  const { remove, labels, disabled } = useUpload();
  const locale = useLocale();
  return (
    <Button
      data-slot="file-upload-remove"
      variant="ghost"
      size="icon-sm"
      aria-label={fillLabel(locale, labels.remove, { name: entry.file.name })}
      disabled={disabled}
      className={cn('not-aria-disabled:hover:bg-accent', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) remove(entry);
      }}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </Button>
  );
}

export interface FileUploadRetryProps extends ButtonProps {}

/** Shown when an upload failed. Sends the file again. */
function FileUploadRetry({ children, onClick, className, ...props }: FileUploadRetryProps) {
  const entry = useEntry();
  const { retry, labels } = useUpload();
  const locale = useLocale();
  if (entry.status !== 'error') return null;
  return (
    <Button
      data-slot="file-upload-retry"
      variant="ghost"
      size="icon-sm"
      aria-label={fillLabel(locale, labels.retry, { name: entry.file.name })}
      className={cn('not-aria-disabled:hover:bg-accent', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) retry(entry);
      }}
      {...props}
    >
      {children ?? <RotateCcwIcon aria-hidden="true" />}
    </Button>
  );
}

export interface FileUploadRejectionsProps extends ComponentProps<'div'> {
  /** Your own element instead of the box. */
  render?: ReactElement;
}

/** Which files were not added the last time, and why. */
function FileUploadRejections({ render, className, ref, ...props }: FileUploadRejectionsProps) {
  const { rejections, dismiss, labels } = useUpload();
  const element = useRender({
    defaultTagName: 'div',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'file-upload-rejections',
      className: cn(
        'sn-cut-x items-stretch text-sm *:rounded-lg *:border *:border-transparent',
        'transition-[opacity,translate] duration-160 starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
        className,
      ),
      children: (
        <>
          <span aria-hidden="true" className="flex w-9 shrink-0 justify-center bg-destructive pt-3 text-destructive-foreground">
            <CircleAlertIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 items-start gap-2 bg-block py-1.5 ps-3 pe-1.5 text-secondary-foreground">
            <ul className="m-0 grid min-w-0 flex-1 list-none gap-1 py-1 ps-0 text-start leading-5">
              {rejections.map((item) => (
                <li key={idOf(item.file)} className="wrap-anywhere">
                  {item.message}
                </li>
              ))}
            </ul>
            <Button variant="ghost" size="icon-sm" aria-label={labels.dismiss} onClick={dismiss}>
              <XIcon aria-hidden="true" />
            </Button>
          </div>
        </>
      ),
      ...props,
    },
  });
  return rejections.length ? element : null;
}

export interface FileUploaderProps extends Omit<FileUploadProps, 'children'> {
  /** A line under the invitation, such as which files and how large. */
  hint?: ReactNode;
}

/** The ready-made upload: a place to drop files, a browse button, the list and what went wrong. */
function FileUploader({ hint, ...props }: FileUploaderProps) {
  return (
    <FileUpload {...props}>
      <FileUploaderBody hint={hint} />
    </FileUpload>
  );
}

function FileUploaderBody({ hint }: { hint?: ReactNode }) {
  const { multiple, labels } = useUpload();
  return (
    <>
      <FileUploadDropzone>
        {/* A slit to post files through. It opens when somebody comes with some. */}
        <span
          aria-hidden="true"
          data-slot="file-upload-mouth"
          className="my-1 h-3 w-32 max-w-full rounded-full border border-transparent bg-input [scale:1_0.25] [transition:scale_var(--spring-loose),background-color_120ms] group-hover/dropzone:[scale:1_0.42] group-data-dragging/dropzone:bg-primary-foreground group-data-dragging/dropzone:[scale:1.12_1] motion-reduce:transition-[background-color] forced-colors:bg-[CanvasText]"
        />
        <span className="grid gap-0.5">
          <span className="text-sm font-medium">{multiple ? labels.dropFiles : labels.dropFile}</span>
          {hint ? <span className="text-sm text-muted-foreground in-data-dragging:text-primary-foreground">{hint}</span> : null}
        </span>
        <FileUploadTrigger />
      </FileUploadDropzone>
      <FileUploadRejections />
      <FileUploadList />
    </>
  );
}

export {
  FileUpload,
  FileUploadDropzone,
  FileUploader,
  FileUploadItem,
  FileUploadList,
  FileUploadName,
  FileUploadPreview,
  FileUploadProgress,
  FileUploadRejections,
  FileUploadRemove,
  FileUploadRetry,
  FileUploadTrigger,
  formatFileSize,
};
