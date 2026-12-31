'use client';

import { PaperclipIcon, SquareIcon } from 'lucide-react';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { AttachmentFile, AttachmentGroup } from '../attachment/attachment.tsx';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button, type ButtonProps } from '../button/button.tsx';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import type { ChatStatus } from '../message/types.ts';

const defaultLabels = defineLabels({
  field: 'Message',
  send: 'Send',
  queue: 'Add to the queue',
  stop: 'Stop',
  attach: 'Attach files',
  drop: 'Drop to attach',
  failed: 'Not sent. Your message is back in the box.',
  tooLarge: '{name} is too large to attach.',
  wrongType: '{name} is not a kind of file you can attach here.',
  tooMany: 'No room for {name}. Remove a file first.',
  commands: 'Commands and mentions',
  results: { one: '{count} match', other: '{count} matches' },
});

export type PromptInputLabels = typeof defaultLabels;

export interface PromptInputMessage {
  text: string;
  files: File[];
}

export interface PromptInputMenuItem {
  value: string;
  /** Shown in the menu. The value is used without it. */
  label?: string;
  /** A short explanation beside the label. */
  description?: string;
}

export interface PromptInputMenu {
  /** The character that opens it, such as `/` or `@`. */
  trigger: string;
  items: readonly PromptInputMenuItem[];
  /**
   * Called when an item is chosen. Return the text to put in its place, or
   * nothing to remove what was typed. Without it the trigger and value stay.
   */
  onSelect?: (item: PromptInputMenuItem) => string | void;
}

export type PromptInputRejection = { file: File; reason: 'type' | 'size' | 'count' };

interface PromptInputContextValue {
  text: string;
  setText: (text: string) => void;
  files: readonly File[];
  addFiles: (files: readonly File[]) => void;
  removeFile: (file: File) => void;
  submit: () => void;
  stop?: () => void;
  running: boolean;
  queues: boolean;
  disabled: boolean;
  picker: RefObject<HTMLInputElement | null>;
  labels: PromptInputLabels;
}

const PromptInputContext = createContext<PromptInputContextValue | null>(null);

function usePromptInput(): PromptInputContextValue {
  const context = use(PromptInputContext);
  if (!context) throw new Error('This part belongs inside <PromptInput>.');
  return context;
}

/** The same test the `accept` attribute uses. */
function accepts(file: File, accept: string | undefined): boolean {
  if (!accept) return true;
  return accept.split(',').some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith('/*')) return file.type.startsWith(rule.slice(0, -1));
    return file.type === rule;
  });
}

const NO_FILES: readonly File[] = [];

export interface PromptInputProps extends Omit<ComponentProps<'form'>, 'onSubmit' | 'defaultValue'> {
  /**
   * Called with what was written. The box empties at once. If it throws or the
   * promise is rejected, the text and files come back.
   */
  onSubmit?: (message: PromptInputMessage) => unknown;
  /**
   * While it is `submitted` or `streaming`, the send button stops instead.
   * @default 'ready'
   */
  status?: ChatStatus;
  /** Called by the stop button. */
  onStop?: () => void;
  /** Takes messages written while a reply is running, to send later. */
  onQueue?: (message: PromptInputMessage) => unknown;
  /** The text, when you keep the draft. */
  value?: string;
  /** The starting text. */
  defaultValue?: string;
  /** Called on every change of the text. */
  onValueChange?: (value: string) => void;
  /** The attached files, when you keep them. */
  files?: readonly File[];
  /** Called when files are attached or removed. */
  onFilesChange?: (files: readonly File[]) => void;
  /** Which files can be attached, as for a file input: `image/*,.pdf`. */
  accept?: string;
  /** The most files at once. */
  maxFiles?: number;
  /** The largest file, in bytes. */
  maxSize?: number;
  /** Called with files that were turned away. A sentence is also shown. */
  onFileReject?: (rejections: PromptInputRejection[]) => void;
  /**
   * Nothing can be typed or sent. Do not set it while a reply is running.
   * @default false
   */
  disabled?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<PromptInputLabels>;
}

/** Where a message is written: text, files and a button that sends or stops. */
function PromptInput({
  onSubmit,
  status = 'ready',
  onStop,
  onQueue,
  value,
  defaultValue = '',
  onValueChange,
  files: ownFiles,
  onFilesChange,
  accept,
  maxFiles,
  maxSize,
  onFileReject,
  disabled = false,
  labels: own,
  className,
  children,
  onClick,
  onReset,
  onDragOver,
  onDragLeave,
  onDrop,
  ...props
}: PromptInputProps) {
  const labels = useLabels('prompt-input', defaultLabels, own);
  const locale = useLocale();
  const [text, setText] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const [files, setFiles] = useControllableState<readonly File[]>({ value: ownFiles, defaultValue: NO_FILES, onChange: onFilesChange });
  const [problem, setProblem] = useState('');
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const running = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const addFiles = (incoming: readonly File[]): void => {
    if (disabled || !incoming.length) return;
    const rejected: PromptInputRejection[] = [];
    const taken: File[] = [];
    for (const file of incoming) {
      if (!accepts(file, accept)) rejected.push({ file, reason: 'type' });
      else if (maxSize !== undefined && file.size > maxSize) rejected.push({ file, reason: 'size' });
      else if (maxFiles !== undefined && files.length + taken.length >= maxFiles) rejected.push({ file, reason: 'count' });
      else taken.push(file);
    }
    if (taken.length) setFiles((current) => [...current, ...taken]);
    const first = rejected[0];
    const sentence = first
      ? fillLabel(locale, { type: labels.wrongType, size: labels.tooLarge, count: labels.tooMany }[first.reason], { name: first.file.name })
      : '';
    setProblem(sentence);
    if (sentence) {
      announce(sentence, 'assertive');
      onFileReject?.(rejected);
    }
  };

  const submit = (): void => {
    const message = { text: text.trim(), files: [...files] };
    const send = running ? onQueue : onSubmit;
    if (disabled || !send || (!message.text && !message.files.length)) return;
    setText('');
    setFiles(NO_FILES);
    setProblem('');
    const giveBack = (): void => {
      setText((current) => [message.text, current].filter(Boolean).join('\n'));
      setFiles((current) => [...message.files, ...current]);
      setProblem(labels.failed);
      announce(labels.failed, 'assertive');
    };
    try {
      const result = send(message);
      if (result instanceof Promise) result.catch(giveBack);
    } catch {
      // A kept draft has not emptied yet. Giving back now would add to what was just sent.
      queueMicrotask(giveBack);
    }
  };

  const context: PromptInputContextValue = {
    text,
    setText: (next) => {
      setProblem('');
      setText(next);
    },
    files,
    addFiles,
    removeFile: (file) => setFiles((current) => current.filter((other) => other !== file)),
    submit,
    stop: onStop,
    running,
    queues: Boolean(onQueue),
    disabled,
    picker,
    labels,
  };

  const carriesFiles = (event: React.DragEvent): boolean => !disabled && event.dataTransfer.types.includes('Files');

  return (
    <PromptInputContext value={context}>
      <form
        data-slot="prompt-input"
        data-dragging={dragging || undefined}
        data-disabled={disabled || undefined}
        className={cn('relative flex w-full min-w-0 cursor-text flex-col sn-well rounded-2xl p-2 text-sm', className)}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        onReset={(event) => {
          onReset?.(event);
          if (event.defaultPrevented) return;
          setText(defaultValue);
          setFiles(NO_FILES);
          setProblem('');
        }}
        onDragOver={(event) => {
          onDragOver?.(event);
          if (!carriesFiles(event)) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          onDragLeave?.(event);
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          onDrop?.(event);
          if (event.defaultPrevented || !carriesFiles(event)) return;
          event.preventDefault();
          setDragging(false);
          addFiles([...event.dataTransfer.files]);
        }}
        onClick={(event) => {
          onClick?.(event);
          // The whole block reads as the field.
          if (!event.defaultPrevented && event.target === event.currentTarget) event.currentTarget.querySelector('textarea')?.focus();
        }}
        {...props}
      >
        {children}
        <input
          ref={picker}
          type="file"
          hidden
          multiple={maxFiles !== 1}
          accept={accept}
          onChange={(event) => {
            addFiles([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
        {problem ? (
          <p data-slot="prompt-input-problem" className="px-2 pt-1.5 text-xs leading-5 text-pretty text-destructive-ink">
            {problem}
          </p>
        ) : null}
        <div
          aria-hidden="true"
          data-slot="prompt-input-drop"
          className={cn(
            'pointer-events-none absolute inset-1 z-3 grid place-items-center rounded-xl bg-primary font-medium text-primary-foreground [transition:clip-path_var(--spring-pop),opacity_100ms] motion-reduce:[transition:opacity_100ms]',
            dragging ? 'opacity-100 [clip-path:inset(0_round_0.75rem)]' : 'opacity-0 [clip-path:inset(30%_20%_round_1.5rem)]',
          )}
        >
          {labels.drop}
        </div>
      </form>
    </PromptInputContext>
  );
}

const fileIds = new WeakMap<File, number>();
let lastFileId = 0;

/** Two files can share a name, a size and a date, so each one gets a number. */
function fileId(file: File): number {
  const id = fileIds.get(file) ?? ++lastFileId;
  fileIds.set(file, id);
  return id;
}

/** The files that are attached, above the text. */
function PromptInputAttachments({ className, ...props }: ComponentProps<'div'>) {
  const { files, removeFile, disabled } = usePromptInput();
  return (
    // The box grows for the first file and shrinks after the last one, instead of jumping.
    <AutoHeight className="-order-1">
      <AttachmentGroup data-slot="prompt-input-attachments" className={cn('not-empty:p-1 not-empty:pb-2', className)} {...props}>
        {files.map((file) => (
          <AttachmentFile
            key={fileId(file)}
            file={file}
            className="bg-muted"
            onRemove={disabled ? undefined : () => removeFile(file)}
          />
        ))}
      </AttachmentGroup>
    </AutoHeight>
  );
}

/** What is being typed: the trigger, the words after it, and where they start. */
function findToken(text: string, caret: number, menus: readonly PromptInputMenu[]) {
  const before = text.slice(0, caret);
  const start = Math.max(before.lastIndexOf(' '), before.lastIndexOf('\n')) + 1;
  const word = before.slice(start);
  const menu = menus.find((entry) => word.startsWith(entry.trigger));
  if (!menu) return undefined;
  const query = word.slice(menu.trigger.length).toLocaleLowerCase();
  const items = menu.items.filter((item) => `${item.value} ${item.label ?? ''}`.toLocaleLowerCase().includes(query));
  return { menu, start, caret, items };
}

export interface PromptInputTextareaProps extends Omit<ComponentProps<'textarea'>, 'value' | 'defaultValue'> {
  /** Menus that open as you type, for commands and mentions. */
  menus?: readonly PromptInputMenu[];
}

/** Opens the menu below the box when there is no room above it. */
function placeMenu(menu: HTMLDivElement | null): void {
  const box = menu?.parentElement?.getBoundingClientRect();
  if (!menu || !box) return;
  const needed = menu.offsetHeight + 8;
  if (box.top < needed && window.innerHeight - box.bottom > box.top) menu.dataset.side = 'bottom';
}

/**
 * The text. Enter sends and Shift with Enter starts a new line. Screen readers call
 * it “Message”. For another name use `aria-label`, or `aria-labelledby` with the id
 * of a label people can see.
 */
function PromptInputTextarea({
  menus,
  className,
  onChange,
  onKeyDown,
  onPaste,
  onSelect,
  onBlur,
  ref,
  rows = 1,
  ...props
}: PromptInputTextareaProps) {
  const { text, setText, submit, addFiles, disabled, labels } = usePromptInput();
  const locale = useLocale();
  const field = useRef<HTMLTextAreaElement | null>(null);
  const [caret, setCaret] = useState(0);
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState<number>();
  const listId = useId();
  const found = menus ? findToken(text, caret, menus) : undefined;
  const token = found && found.start !== dismissed && found.items.length ? found : undefined;
  const active = token ? Math.min(index, token.items.length - 1) : 0;
  const count = token?.items.length ?? 0;

  // `field-sizing` does the growing where it exists. Elsewhere the height is measured.
  useLayoutEffect(() => {
    const element = field.current;
    if (!element || CSS.supports('field-sizing', 'content')) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }, [text]);

  useEffect(() => {
    if (count) announce(fillLabel(locale, labels.results, { count }));
  }, [count, labels.results, locale]);

  useEffect(() => {
    if (token) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [token, active, listId]);

  const choose = (item: PromptInputMenuItem): void => {
    if (!token) return;
    const { menu, start } = token;
    const insert = menu.onSelect ? (menu.onSelect(item) ?? '') : `${menu.trigger}${item.value} `;
    const next = `${text.slice(0, start)}${insert}${text.slice(token.caret)}`;
    setText(next);
    setIndex(0);
    const at = start + insert.length;
    setCaret(at);
    requestAnimationFrame(() => field.current?.setSelectionRange(at, at));
  };

  const menuKeys = (event: ReactKeyboardEvent): boolean => {
    if (!token) return false;
    const item = token.items[active];
    if (event.key === 'ArrowDown') setIndex((active + 1) % count);
    else if (event.key === 'ArrowUp') setIndex((active - 1 + count) % count);
    else if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && item) choose(item);
    else if (event.key === 'Escape') {
      setDismissed(token.start);
      event.stopPropagation();
    } else return false;
    event.preventDefault();
    return true;
  };

  return (
    <>
      <textarea
        ref={mergeRefs(field, ref)}
        data-slot="prompt-input-textarea"
        aria-label={props['aria-labelledby'] ? undefined : labels.field}
        aria-autocomplete={menus ? 'list' : undefined}
        aria-controls={token ? listId : undefined}
        aria-activedescendant={token ? `${listId}-${active}` : undefined}
        rows={rows}
        value={text}
        disabled={disabled}
        dir="auto"
        className={cn(
          'field-sizing-content max-h-48 w-full min-w-0 resize-none bg-transparent px-2 py-1.5 leading-6 placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed pointer-coarse:text-base', // lint-ok: outline - the well around it draws the ring
          className,
        )}
        {...props}
        onChange={(event) => {
          onChange?.(event);
          setText(event.target.value);
          setCaret(event.target.selectionStart);
          setIndex(0);
          setDismissed(undefined);
        }}
        onSelect={(event) => {
          onSelect?.(event);
          setCaret(event.currentTarget.selectionStart);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (token) setDismissed(token.start);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          // Enter and Escape belong to the input method while it is composing.
          if (event.defaultPrevented || isComposing(event)) return;
          if (menuKeys(event)) return;
          // On a touch keyboard Enter is the only way to a new line, so the button sends.
          if (event.key === 'Enter' && !event.shiftKey && !window.matchMedia('(pointer: coarse)').matches) {
            event.preventDefault();
            submit();
          }
        }}
        onPaste={(event) => {
          onPaste?.(event);
          const pasted = [...event.clipboardData.files];
          if (event.defaultPrevented || !pasted.length) return;
          event.preventDefault();
          addFiles(pasted);
        }}
      />
      {token ? (
        // Typing opens it, so it is there at once.
        <div
          ref={placeMenu}
          id={listId}
          role="listbox"
          aria-label={labels.commands}
          data-slot="prompt-input-menu"
          className="absolute inset-x-0 bottom-full z-10 isolate mx-auto mb-2 max-h-56 sn-popup data-[side=bottom]:top-full data-[side=bottom]:bottom-auto data-[side=bottom]:mt-2 data-[side=bottom]:mb-0"
        >
          {token.items.map((item, at) => (
            <div
              key={item.value}
              id={`${listId}-${at}`}
              role="option"
              aria-selected={at === active}
              data-highlighted={at === active ? '' : undefined}
              className="sn-option flex-wrap gap-x-3"
              // Keeps the caret in the text.
              onPointerDown={(event) => event.preventDefault()}
              onPointerMove={() => setIndex(at)}
              onClick={() => choose(item)}
            >
              <span className="font-medium">{item.label ?? item.value}</span>
              {item.description ? <span className="text-muted-foreground">{item.description}</span> : null}
            </div>
          ))}
          <Glider match="[data-highlighted]" pace="quick" className="rounded-[calc(var(--radius)*1.4-var(--spacing))] bg-accent" />
        </div>
      ) : null}
    </>
  );
}

/** The row under the text. */
function PromptInputToolbar({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="prompt-input-toolbar" className={cn('flex min-w-0 cursor-default items-end gap-1 pt-1', className)} {...props} />;
}

/** Buttons and pickers at the start of the toolbar, such as a model picker. */
function PromptInputTools({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="prompt-input-tools" className={cn('flex min-w-0 flex-1 flex-wrap items-center gap-1', className)} {...props} />;
}

export interface PromptInputAttachButtonProps extends ButtonProps {
  className?: string;
}

/** Opens the file chooser. Files can also be pasted or dropped. */
function PromptInputAttachButton({ className, onClick, children, ...props }: PromptInputAttachButtonProps) {
  const { picker, disabled, labels } = usePromptInput();
  return (
    <Button
      data-slot="prompt-input-attach"
      variant="ghost"
      size="icon-sm"
      aria-label={labels.attach}
      disabled={disabled}
      className={cn('text-muted-foreground', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) picker.current?.click();
      }}
      {...props}
    >
      {children ?? <PaperclipIcon aria-hidden="true" />}
    </Button>
  );
}

export interface PromptInputSubmitProps extends ButtonProps {
  className?: string;
}

/** Sends. It comes loose when there is something to send, and turns into stop while a reply runs. */
function PromptInputSubmit({ className, onClick, ...props }: PromptInputSubmitProps) {
  const { text, files, running, queues, stop, submit, disabled, labels } = usePromptInput();
  const button = useRef<HTMLButtonElement>(null);
  const full = text.trim() !== '' || files.length > 0;
  const queueing = running && queues && full;
  const stops = running && !queueing;
  const ready = stops ? Boolean(stop) : full && (!running || queues);
  const was = useRef(ready);
  // The extra stop button can leave while it has focus.
  const keepFocus = useCallback((node: HTMLElement | null) => () => {
    if (document.activeElement === node) button.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (ready && !was.current && button.current) motion(button.current, { scale: ['0.82', '1'] }, { spring: 'loose' });
    was.current = ready;
  }, [ready]);

  return (
    <div className="ms-auto flex shrink-0 items-center gap-1">
      {queueing && stop ? (
        <Button ref={keepFocus} data-slot="prompt-input-stop" variant="secondary" size="icon-sm" aria-label={labels.stop} onClick={stop}>
          <SquareIcon aria-hidden="true" className="fill-current" />
        </Button>
      ) : null}
      <Button
        ref={button}
        data-slot="prompt-input-submit"
        data-state={stops ? 'stop' : queueing ? 'queue' : 'send'}
        size="icon-sm"
        variant={ready ? 'default' : 'secondary'}
        aria-label={stops ? labels.stop : queueing ? labels.queue : labels.send}
        disabled={disabled || !ready}
        // Focus stays here after sending, when the button has nothing left to do.
        focusableWhenDisabled
        className={cn(ready && 'rounded-loose', className)}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          if (stops) stop?.();
          else submit();
        }}
        {...props}
      >
        {/* One icon for both, so the arrow leaves and the square arrives. */}
        <AnimatedIcon name="stop" active={stops} />
      </Button>
    </div>
  );
}

export {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
};
