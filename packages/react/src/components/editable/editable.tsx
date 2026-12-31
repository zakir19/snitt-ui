'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { PencilIcon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type EditableBlurAction = 'save' | 'cancel' | 'stay';

const defaultLabels = {
  edit: 'Edit',
  editNamed: 'Edit {name}',
  value: 'Value',
  save: 'Save',
  cancel: 'Cancel',
  saved: 'Saved',
  saving: 'Saving',
  failed: 'Could not save. Try again.',
};

export type EditableLabels = typeof defaultLabels;

/** How long the tick stays where the pencil was. */
const SAVED_FOR = 1200;

type Field = HTMLInputElement | HTMLTextAreaElement;

interface EditableContextValue {
  value: string;
  draft: string;
  setDraft: (draft: string) => void;
  editing: boolean;
  pending: boolean;
  saved: boolean;
  /** Opened or closed by a key, so nothing moves. */
  instant: boolean;
  /** Someone has edited, so what comes back may fade in. */
  used: boolean;
  error: string | null;
  errorId: string;
  disabled: boolean;
  readOnly: boolean;
  what: string;
  placeholder: string;
  labels: EditableLabels;
  field: RefObject<Field | null>;
  edit: (instant: boolean) => void;
  save: () => void;
  cancel: () => void;
}

const EditableContext = createContext<EditableContextValue | null>(null);

function useEditable(): EditableContextValue {
  const context = use(EditableContext);
  if (!context) throw new Error('Editable parts have to be inside an Editable.');
  return context;
}

export interface EditableProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** The saved text, when you own it. */
  value?: string;
  /**
   * The saved text at the start.
   * @default ''
   */
  defaultValue?: string;
  /** Called with the new text once it is saved. */
  onValueChange?: (value: string) => void;
  /**
   * Stores the new text. Return a promise to show that it is being saved, and
   * reject with an `Error` whose message says how to fix it.
   */
  onSave?: (value: string) => unknown;
  /** Whether it is being edited, when you own that. */
  editing?: boolean;
  /**
   * Starts in the editing state.
   * @default false
   */
  defaultEditing?: boolean;
  /** Called when editing starts and ends. */
  onEditingChange?: (editing: boolean) => void;
  /**
   * What happens when focus leaves while editing.
   * @default 'save'
   */
  blurAction?: EditableBlurAction;
  /** What is being edited, such as “product name”. Names the field and the buttons. */
  label?: string;
  /**
   * Shown in place of an empty value.
   * @default ''
   */
  placeholder?: string;
  /** Sends the saved text with a form under this name. A `Field` around it can name it instead. */
  name?: string;
  /**
   * Stops editing and greys the button.
   * @default false
   */
  disabled?: boolean;
  /**
   * Shows the text with no way to edit it.
   * @default false
   */
  readOnly?: boolean;
  /** Your translations of the built-in texts. */
  labels?: Partial<EditableLabels>;
}

/** Text that turns into a field where it stands. Without children you get the field, the edit button, save and cancel. */
function Editable({
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onSave,
  editing: editingProp,
  defaultEditing = false,
  onEditingChange,
  blurAction = 'save',
  label,
  placeholder = '',
  name,
  disabled: ownDisabled = false,
  readOnly = false,
  labels,
  className,
  children,
  onBlur,
  onKeyDown,
  ref,
  ...props
}: EditableProps) {
  // A `Field` or a fieldset around it can turn it off too.
  const [shut, setShut] = useState(false);
  const disabled = ownDisabled || shut;
  const text = useLabels('editable', defaultLabels, labels);
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [wants, setEditing] = useControllableState({ value: editingProp, defaultValue: defaultEditing, onChange: onEditingChange });
  const editing = wants && !disabled && !readOnly;
  const [typed, setTyped] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);
  const [instant, setInstant] = useState(false);
  const [used, setUsed] = useState(false);
  const [fieldName, setFieldName] = useState('');
  const errorId = useId();
  const root = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => mergeRefs<HTMLDivElement>(root, ref), [ref]);
  const initial = useRef(value);
  const field = useRef<Field | null>(null);
  const form = useRef<HTMLInputElement | null>(null);
  // Read by events that can arrive before the next render, such as a blur while the field is being hidden.
  const open = useRef(editing);
  const busy = useRef(false);
  // A press with a pointer should not leave a focus ring on the pencil it returns to.
  const pointed = useRef(false);
  const started = useRef(editing);
  const draft = typed ?? value;
  const what = label ?? fieldName;

  useLayoutEffect(() => {
    open.current = editing;
  }, [editing]);

  // Also when the parent opens it, from a menu item for instance. Not when it is open from the start.
  useLayoutEffect(() => {
    if (editing === started.current) return;
    started.current = editing;
    const input = field.current;
    if (!editing || !input) return;
    input.focus();
    input.select();
    // Selecting can scroll a long text to its end, and the letters would jump.
    input.scrollLeft = 0;
  }, [editing]);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // A `Field` label points at the hidden input, and Base UI ties the two together after the first render.
  // Read from the page after every render: the label and a disabled fieldset can change without a prop here.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setFieldName(form.current?.labels?.[0]?.textContent ?? '');
    setShut(form.current?.matches(':disabled') ?? false);
  });

  // A form reset puts the hidden input back, so the text has to go with it.
  useEffect(() => {
    const owner = form.current?.form;
    if (!owner) return;
    const reset = (event: Event): void => {
      if (event.defaultPrevented) return;
      setValue(initial.current);
      setEditing(false);
      setTyped(null);
      setError(null);
    };
    owner.addEventListener('reset', reset);
    return () => owner.removeEventListener('reset', reset);
  }, [setValue, setEditing]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(0), SAVED_FOR);
    return () => clearTimeout(timer);
  }, [saved]);

  const close = (): void => {
    // Focus goes back to the pencil, unless the person has already moved on.
    const held = root.current?.contains(document.activeElement);
    open.current = false;
    flushSync(() => {
      setEditing(false);
      setTyped(null);
      setError(null);
    });
    const trigger = root.current?.querySelector<HTMLElement>('[data-slot=editable-trigger]');
    // Browsers that do not know `focusVisible` ignore it.
    if (held) trigger?.focus(pointed.current ? ({ focusVisible: false } as FocusOptions) : undefined);
  };

  const fail = (reason: unknown): void => {
    const why = typeof reason === 'string' ? reason : reason instanceof Error && reason.message ? reason.message : text.failed;
    busy.current = false;
    setPending(false);
    setError(why);
    announce(why, 'assertive');
  };

  const keep = (next: string): void => {
    busy.current = false;
    setPending(false);
    setValue(next);
    setSaved((count) => count + 1);
    announce(text.saved);
    close();
  };

  const save = (): void => {
    if (!open.current || busy.current) return;
    const input = field.current;
    if (input && !input.checkValidity()) return fail(input.validationMessage);
    const next = draft;
    if (next === value) return close();
    let result: unknown;
    try {
      result = onSave?.(next);
    } catch (reason) {
      return fail(reason);
    }
    if (typeof (result as PromiseLike<unknown> | undefined)?.then !== 'function') return keep(next);
    busy.current = true;
    setPending(true);
    setError(null);
    announce(text.saving);
    (result as PromiseLike<unknown>).then(() => keep(next), fail);
  };

  const cancel = (): void => {
    if (!busy.current) close();
  };

  const edit = (quick: boolean): void => {
    if (disabled || readOnly) return;
    open.current = true;
    // In the same task as the press, so a phone still opens its keyboard.
    flushSync(() => {
      setInstant(quick);
      setUsed(true);
      setSaved(0);
      setTyped(null);
      setError(null);
      setEditing(true);
    });
  };

  const blur = (event: FocusEvent<HTMLDivElement>): void => {
    onBlur?.(event);
    if (!open.current || blurAction === 'stay') return;
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    // Switching to another window also blurs, but the field keeps focus.
    if (document.activeElement === event.target) return;
    if (blurAction === 'save') save();
    else cancel();
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    pointed.current = false;
    if (event.defaultPrevented || !editing || isComposing(event)) return;
    if (event.key === 'Escape') {
      // Kept from a dialog around it: Escape closes the field first.
      event.preventDefault();
      event.stopPropagation();
      setInstant(true);
      cancel();
    } else if (event.key === 'Enter' && event.target === field.current) {
      const multiline = field.current?.tagName === 'TEXTAREA';
      if (multiline && !event.metaKey && !event.ctrlKey) return;
      event.preventDefault();
      setInstant(true);
      save();
    }
  };

  return (
    <EditableContext
      value={{
        value,
        draft,
        setDraft: (next) => {
          setTyped(next);
          setError(null);
        },
        editing,
        pending,
        saved: saved > 0,
        instant,
        used,
        error,
        errorId,
        disabled,
        readOnly,
        what,
        placeholder,
        labels: text,
        field,
        edit,
        save,
        cancel,
      }}
    >
      <div
        ref={refs}
        role="group"
        aria-label={what || undefined}
        data-slot="editable"
        data-editing={editing || undefined}
        data-disabled={disabled || undefined}
        data-invalid={error ? '' : undefined}
        onBlur={blur}
        onPointerDown={() => {
          pointed.current = true;
        }}
        onKeyDown={keys}
        className={cn(
          // The text takes what it needs and the buttons stand right after it, however long it is.
          'relative grid max-w-full min-w-0 grid-cols-[minmax(0,max-content)_auto] items-center justify-start gap-0.5 text-start',
          'has-[textarea]:grid-cols-[minmax(0,1fr)] has-[textarea]:justify-items-start',
          // Under several lines the pencil stands at the start, in line with the text.
          '[&:has(textarea)>[data-editable-trigger]]:-ms-2',
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <EditableArea>
              <EditablePreview />
              <EditableInput />
            </EditableArea>
            <EditableTrigger />
            <EditableActions />
            <EditableError />
          </>
        )}
        {/* Carries the saved text into a form and takes the name a `Field` gives. */}
        <FieldPrimitive.Control
          ref={form}
          disabled={ownDisabled}
          render={({ value: _value, defaultValue: _default, ...own }: ComponentProps<'input'>) => (
            <input
              {...own}
              name={own.name ?? name}
              value={value}
              readOnly
              type="text"
              data-slot="editable-value"
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
              // A click on a field’s label lands here.
              onFocus={() => root.current?.querySelector<HTMLElement>('[data-slot=editable-trigger]')?.focus()}
            />
          )}
        />
      </div>
    </EditableContext>
  );
}

export interface EditableAreaProps extends ComponentProps<'div'> {}

/** Where the text and the field lie on top of each other, so nothing moves between them. */
function EditableArea({ className, ...props }: EditableAreaProps) {
  return (
    <div
      data-slot="editable-area"
      className={cn(
        // Pulled out by its own padding and border, so the resting text lines up with the text around it.
        'group/area -ms-2.25 grid max-w-[calc(100%+0.5625rem)] min-w-24 grid-cols-[minmax(0,1fr)] has-[textarea]:w-[calc(100%+0.5625rem)]',
        // Small type would make a phone zoom in when the field takes focus.
        'pointer-coarse:text-[max(1rem,1em)]',
        className,
      )}
      {...props}
    />
  );
}

/** What both the text and the field are made of. */
const metrics = 'col-start-1 row-start-1 w-full min-w-0 border ps-2 py-1';

export interface EditablePreviewProps extends ComponentProps<'span'> {}

/** The text at rest. Clicking it edits too; the button beside it is what the keyboard uses. */
function EditablePreview({ className, children, onClick, ...props }: EditablePreviewProps) {
  const { value, draft, editing, placeholder, disabled, readOnly, edit } = useEditable();
  const shown = editing ? draft : value;
  const editable = !disabled && !readOnly;
  return (
    <span
      // The text picks its own direction, the same in both states.
      dir="auto"
      data-slot="editable-preview"
      data-empty={!shown || undefined}
      onClick={(event) => {
        onClick?.(event);
        // Someone who dragged across the text wants to copy it.
        if (event.defaultPrevented || window.getSelection()?.toString()) return;
        edit(false);
      }}
      className={cn(
        metrics,
        'overflow-hidden rounded-lg border-transparent pe-2.5 text-ellipsis whitespace-pre transition-colors duration-120',
        'in-[[data-slot=editable-area]:has(textarea)]:wrap-anywhere in-[[data-slot=editable-area]:has(textarea)]:whitespace-pre-wrap',
        editable && 'cursor-text hover:bg-accent',
        'data-empty:text-muted-foreground in-data-disabled:text-muted-foreground',
        // While editing it only holds the space, at the width of what has been typed.
        editing && 'invisible',
        className,
      )}
      {...props}
    >
      {children ?? (shown ? (shown.endsWith('\n') ? `${shown}\u200B` : shown) : placeholder || '\u200B')}
    </span>
  );
}

const fieldClass = cn(
  metrics,
  'sn-well sn-focus-inset rounded-lg pe-2 text-start tracking-[inherit] [font:inherit] [text-transform:inherit] in-data-invalid:border-destructive-edge',
  // The box is drawn around the text; the text itself is already there.
  '[transition:background-color_120ms,border-color_120ms] starting:border-transparent starting:bg-transparent',
);

function useFieldProps() {
  const { draft, setDraft, editing, pending, error, errorId, what, placeholder, labels, field } = useEditable();
  return {
    ref: (node: Field | null) => {
      field.current = node;
    },
    hidden: !editing,
    value: draft,
    dir: 'auto' as const,
    readOnly: pending,
    placeholder: placeholder || undefined,
    'aria-label': what || labels.value,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    onChange: (event: { target: Field }) => setDraft(event.target.value),
  };
}

export interface EditableInputProps extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'ref'> {}

/** The one line field. `type`, `required`, `maxLength` and `pattern` are checked before saving. */
function EditableInput({ className, onChange, ...props }: EditableInputProps) {
  const own = useFieldProps();
  return (
    <input
      type="text"
      size={1}
      data-slot="editable-input"
      {...own}
      onChange={(event) => {
        onChange?.(event);
        own.onChange(event);
      }}
      className={cn(fieldClass, className)}
      {...props}
    />
  );
}

export interface EditableTextareaProps extends Omit<ComponentProps<'textarea'>, 'value' | 'defaultValue' | 'ref'> {}

/** For several lines. Enter adds a line, Control or Command with Enter saves. */
function EditableTextarea({ className, onChange, ...props }: EditableTextareaProps) {
  const own = useFieldProps();
  return (
    <textarea
      rows={1}
      cols={1}
      data-slot="editable-textarea"
      {...own}
      onChange={(event) => {
        onChange?.(event);
        own.onChange(event);
      }}
      // As tall as the text behind it, so it never scrolls.
      className={cn(fieldClass, 'h-full resize-none overflow-hidden wrap-anywhere whitespace-pre-wrap', className)}
      {...props}
    />
  );
}

export interface EditableTriggerProps extends ButtonProps {}

/** The pencil. A tick draws in its place for a moment after a save. */
function EditableTrigger({ children, className, onClick, ...props }: EditableTriggerProps) {
  const { editing, saved, used, instant, disabled, readOnly, what, labels, edit } = useEditable();
  if (editing || readOnly) return null;
  return (
    <Button
      data-slot="editable-trigger"
      data-editable-trigger=""
      variant="ghost"
      size="icon-sm"
      aria-label={what ? labels.editNamed.replace('{name}', () => what) : labels.edit}
      disabled={disabled}
      data-saved={saved || undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) edit(event.detail === 0);
      }}
      className={cn(
        'text-muted-foreground',
        used && !instant && '[transition:opacity_120ms,background-color_120ms,scale_var(--spring-pop)] starting:opacity-0',
        className,
      )}
      {...props}
    >
      {children ??
        (saved ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-slot="editable-saved" className="text-success-ink">
            <path d="M5 12.5 10 17.5 19 7" pathLength="1" className="sn-draw [stroke-dasharray:1] [stroke-dashoffset:0] starting:[stroke-dashoffset:1]" />
          </svg>
        ) : (
          <PencilIcon aria-hidden="true" />
        ))}
    </Button>
  );
}

export interface EditableActionsProps extends ComponentProps<'div'> {}

/** Save and cancel, one block cut in two. It comes out of the end of the field. */
function EditableActions({ className, children, onPointerDown, ...props }: EditableActionsProps) {
  const { editing, instant } = useEditable();
  if (!editing) return null;
  return (
    <div
      data-slot="editable-actions"
      data-instant={instant || undefined}
      // Focus stays in the field, also in Safari, which does not focus a pressed button.
      onPointerDown={(event) => {
        onPointerDown?.(event);
        event.preventDefault();
      }}
      className={cn(
        'sn-cut-x shrink-0',
        'transition-[translate,opacity] duration-150 ease-(--ease-snap) starting:-translate-x-1 starting:opacity-0 rtl:starting:translate-x-1',
        'data-instant:transition-none motion-reduce:starting:translate-x-0',
        className,
      )}
      {...props}
    >
      {children ?? (
        <>
          <EditableSubmit />
          <EditableCancel />
        </>
      )}
    </div>
  );
}

export interface EditableSubmitProps extends ButtonProps {}

/** Saves. Shows that it is working while `onSave` runs. */
function EditableSubmit({ children, onClick, ...props }: EditableSubmitProps) {
  const { save, pending, labels } = useEditable();
  return (
    <Button
      data-slot="editable-submit"
      variant="soft"
      size="icon-sm"
      aria-label={labels.save}
      loading={pending}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) save();
      }}
      {...props}
    >
      {children ?? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5 10 17.5 19 7" />
        </svg>
      )}
    </Button>
  );
}

export interface EditableCancelProps extends ButtonProps {}

/** Puts the saved text back. */
function EditableCancel({ children, onClick, ...props }: EditableCancelProps) {
  const { cancel, pending, labels } = useEditable();
  return (
    <Button
      data-slot="editable-cancel"
      variant="secondary"
      size="icon-sm"
      aria-label={labels.cancel}
      disabled={pending}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) cancel();
      }}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </Button>
  );
}

export interface EditableErrorProps extends ComponentProps<'p'> {}

/** Why it was not saved, under the field. */
function EditableError({ className, children, ...props }: EditableErrorProps) {
  const { error, errorId } = useEditable();
  if (!error) return null;
  return (
    <p
      id={errorId}
      data-slot="editable-error"
      className={cn('col-span-full m-0 text-sm leading-5 font-normal tracking-normal text-destructive-ink', className)}
      {...props}
    >
      {children ?? error}
    </p>
  );
}

export {
  Editable,
  EditableActions,
  EditableArea,
  EditableCancel,
  EditableError,
  EditableInput,
  EditablePreview,
  EditableSubmit,
  EditableTextarea,
  EditableTrigger,
};
