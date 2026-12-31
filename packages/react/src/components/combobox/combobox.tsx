'use client';

import { Combobox as ComboboxPrimitive } from '@base-ui/react/combobox';
import { cva } from 'class-variance-authority';
import { SearchIcon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type ComboboxSize = 'sm' | 'default' | 'lg';

const defaultLabels = defineLabels({
  clear: 'Clear',
  open: 'Show options',
  remove: 'Remove',
  added: '{name} added',
  removed: '{name} removed',
});

export type ComboboxLabels = typeof defaultLabels;

// The well is the whole row: field, clear button and chevron. 16px text on touch
// screens, because iOS zooms the page when a smaller field gets focus.
const groupVariants = cva(
  'sn-well flex w-full min-w-0 cursor-text items-center gap-1 text-sm pointer-coarse:text-base has-[[data-slot=combobox-input]:disabled]:cursor-not-allowed has-[[data-slot=combobox-input]:disabled]:border-border has-[[data-slot=combobox-input]:disabled]:bg-muted has-[[data-slot=combobox-input]:disabled]:text-muted-foreground',
  {
    variants: {
      size: {
        sm: 'h-8 rounded-md ps-2.5 pe-1',
        default: 'h-9 ps-3 pe-1',
        lg: 'h-11 ps-3.5 pe-1.5 text-base',
      } satisfies Record<ComboboxSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

const iconButton =
  'sn-focus-inset sn-press relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-muted-foreground not-disabled:hover:bg-accent not-disabled:hover:text-accent-foreground disabled:cursor-not-allowed [&_svg]:size-4';

interface ComboboxContextValue {
  /** The visible text field, so a picked value can land in it. */
  input: RefObject<HTMLInputElement | null>;
  /** The button of a `ComboboxTrigger`, when the search lives in the popup. */
  trigger: RefObject<HTMLButtonElement | null>;
  labels: ComboboxLabels;
  /** The whole combobox is disabled or read-only. */
  locked: boolean;
}

const ComboboxContext = createContext<ComboboxContextValue | null>(null);
/** True inside `ComboboxContent`, where the field becomes the search row of the popup. */
const InPopupContext = createContext(false);
/** Set once the first chips are on screen, so that only later ones slice in. */
const ChipsContext = createContext<RefObject<boolean> | null>(null);

function useCombobox(): ComboboxContextValue {
  const context = use(ComboboxContext);
  if (!context) throw new Error('Combobox parts have to be inside a Combobox or an Autocomplete.');
  return context;
}

/** The new value arrives in the field instead of blinking into it. */
function land(input: HTMLElement | null): void {
  if (!input) return;
  requestAnimationFrame(() => {
    motion(input, { opacity: [0, 1], filter: ['blur(3px)', 'blur(0px)'] }, { duration: 160 });
    motion(input, { translate: ['0 0.45em', '0 0'] }, { spring: 'pop' });
  });
}

/** True for a press with a mouse, finger or pen. What the keyboard does stays instant. */
const isPointerPress = (event: Event): boolean => 'detail' in event && Number(event.detail) > 0;

function nameOf(item: unknown, toLabel?: (value: never) => string): string {
  if (toLabel) return toLabel(item as never);
  if (item && typeof item === 'object' && 'label' in item) return String(item.label);
  return String(item);
}

/** Holds the value, the text and the open state. Give it `items` and it filters them as people type. */
function Combobox<Value, Multiple extends boolean | undefined = false, Item = Value>({
  labels,
  onValueChange,
  ...props
}: ComboboxPrimitive.Root.Props<Value, Multiple, Item> & { labels?: Partial<ComboboxLabels> }) {
  const input = useRef<HTMLInputElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const text = useLabels('combobox', defaultLabels, labels);
  const locale = useLocale();
  // A value that cannot be changed must not offer to be emptied.
  const locked = Boolean(props.disabled || props.readOnly);
  const context = useMemo(() => ({ input, trigger, labels: text, locked }), [text, locked]);
  const chosen = useRef<unknown>(props.value ?? props.defaultValue ?? []);
  useEffect(() => {
    if (props.value !== undefined) chosen.current = props.value;
  }, [props.value]);
  useEffect(() => {
    if (props.multiple) prepareAnnouncer();
  }, [props.multiple]);

  return (
    <ComboboxContext value={context}>
      <ComboboxPrimitive.Root<Value, Multiple, Item>
        {...(props as ComboboxPrimitive.Root.Props<Value, Multiple, Item>)}
        onValueChange={(value, details) => {
          onValueChange?.(value, details);
          if (details.isCanceled) return;
          if (Array.isArray(value)) {
            // Chips appear without focus moving, so say what happened.
            const before = Array.isArray(chosen.current) ? (chosen.current as unknown[]) : [];
            const toLabel = props.itemToStringLabel as ((item: never) => string) | undefined;
            const added = value.filter((item) => !before.includes(item));
            const removed = before.filter((item) => !(value as unknown[]).includes(item));
            if (added.length === 1) announce(fillLabel(locale, text.added, { name: nameOf(added[0], toLabel) }));
            else if (removed.length === 1) announce(fillLabel(locale, text.removed, { name: nameOf(removed[0], toLabel) }));
          } else if (value !== null && details.reason === 'item-press' && isPointerPress(details.event)) {
            land(trigger.current?.querySelector<HTMLElement>('[data-slot=combobox-trigger-value]') ?? input.current);
          }
          chosen.current = value;
        }}
      />
    </ComboboxContext>
  );
}

export interface ComboboxInputProps extends Omit<ComboboxPrimitive.Input.Props, 'className' | 'size'> {
  /**
   * Height of the field.
   * @default 'default'
   */
  size?: ComboboxSize;
  /**
   * Shows the chevron that opens the list. It is left out inside the popup.
   * @default true
   */
  showTrigger?: boolean;
  /**
   * Shows a button that empties the field, once there is something to empty.
   * Off inside the popup, where it would read as clearing the search but
   * clears the chosen value.
   * @default true
   */
  showClear?: boolean;
  /** Goes on the box around the field. */
  className?: string;
}

/**
 * The field people type in. Children sit before the text, for an icon. Inside
 * `ComboboxContent` it becomes the search row of the popup.
 */
function ComboboxInput({ size, showTrigger = true, showClear, className, children, ref, ...props }: ComboboxInputProps) {
  const { input, labels, locked } = useCombobox();
  const inPopup = use(InPopupContext);
  const setRef = useMemo(() => mergeRefs(input, ref), [input, ref]);
  const field = (
    <ComboboxPrimitive.Input
      ref={setRef}
      data-slot="combobox-input"
      className="h-full w-full min-w-0 flex-1 border-0 bg-transparent p-0 text-ellipsis outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed" // lint-ok: outline - the well around it draws the ring
      {...props}
    />
  );
  const clear = (showClear ?? !inPopup) && !locked && !props.disabled && !props.readOnly ? (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      aria-label={labels.clear}
      className={cn(
        iconButton,
        'transition-[opacity,scale] duration-120 data-ending-style:scale-75 data-ending-style:opacity-0 data-starting-style:scale-75 data-starting-style:opacity-0 motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:scale-100',
      )}
    >
      <XIcon aria-hidden="true" />
    </ComboboxPrimitive.Clear>
  ) : null;

  if (inPopup) {
    return (
      <div data-slot="combobox-popup-header" className="sticky top-0 z-10 bg-popover">
        <div className={cn('flex h-10 items-center gap-2 ps-3 pe-1.5 text-sm pointer-coarse:text-base', className)}>
          {children ?? <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
          {field}
          {clear}
        </div>
        <div aria-hidden="true" className="sn-slice" />
      </div>
    );
  }

  return (
    <ComboboxPrimitive.InputGroup data-slot="combobox-input-group" className={cn(groupVariants({ size }), className)}>
      {children ? <span className="flex shrink-0 me-1 text-muted-foreground [&_svg]:size-4">{children}</span> : null}
      {field}
      {clear}
      {showTrigger ? (
        <ComboboxPrimitive.Trigger
          data-slot="combobox-toggle"
          aria-label={labels.open}
          className={iconButton}
          render={(buttonProps, state) => (
            <button {...buttonProps}>
              <AnimatedIcon name="chevron" active={state.open} />
            </button>
          )}
        />
      ) : null}
    </ComboboxPrimitive.InputGroup>
  );
}

export interface ComboboxTriggerProps extends Omit<ComboboxPrimitive.Trigger.Props, 'className'> {
  /**
   * Height of the button.
   * @default 'default'
   */
  size?: ComboboxSize;
  className?: string;
}

/**
 * A button that opens a list with its own search field. Put a `ComboboxValue`
 * inside it and a `ComboboxInput` inside `ComboboxContent`.
 */
function ComboboxTrigger({ size, className, children, ref, ...props }: ComboboxTriggerProps) {
  const { trigger } = useCombobox();
  const setRef = useMemo(() => mergeRefs(trigger, ref), [ref, trigger]);
  return (
    <ComboboxPrimitive.Trigger
      ref={setRef}
      data-slot="combobox-trigger"
      className={cn(
        groupVariants({ size }),
        'sn-target relative cursor-pointer gap-2 pe-2.5 text-start select-none not-data-disabled:hover:bg-accent data-disabled:cursor-not-allowed data-placeholder:text-muted-foreground',
        className,
      )}
      {...props}
    >
      <span data-slot="combobox-trigger-value" className="min-w-0 flex-1 truncate">
        {children}
      </span>
      <ComboboxPrimitive.Icon
        render={(iconProps) => (
          <span {...iconProps} className="flex shrink-0 text-muted-foreground in-data-popup-open:[&_path:first-of-type]:-rotate-90 in-data-popup-open:[&_path:last-of-type]:rotate-90">
            <AnimatedIcon name="chevron" active={false} />
          </span>
        )}
      />
    </ComboboxPrimitive.Trigger>
  );
}

/** The chosen value as text, or your own rendering of it. It adds no element of its own. */
function ComboboxValue(props: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value {...props} />;
}

export interface ComboboxContentProps
  extends
    Omit<ComboboxPrimitive.Popup.Props, 'className'>,
    Pick<ComboboxPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'anchor' | 'side' | 'sideOffset'> {
  className?: string;
}

/** The popup. Its height follows the results with a spring, while the results themselves swap at once. */
function ComboboxContent({
  align = 'start',
  alignOffset,
  anchor,
  side = 'bottom',
  sideOffset = 6,
  className,
  children,
  ref,
  ...props
}: ComboboxContentProps) {
  const { trigger } = useCombobox();
  // With its own search field the popup is a dialog, which needs a name. The
  // button that opened it has one.
  const setRef = useMemo(
    () =>
      mergeRefs((node: HTMLDivElement | null) => {
        const button = trigger.current;
        if (!node || !button || node.hasAttribute('aria-label') || node.hasAttribute('aria-labelledby')) return;
        button.id ||= `${node.id || 'snitt-combobox'}-trigger`;
        node.setAttribute('aria-labelledby', button.id);
      }, ref),
    [ref, trigger],
  );
  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className="z-50 outline-none" // lint-ok: outline - the positioner is never focused, the field is
      >
        <ComboboxPrimitive.Popup
          ref={setRef}
          data-slot="combobox-content"
          className={cn(
            'sn-popup sn-unfold relative flex max-h-[min(22rem,var(--available-height))] w-(--anchor-width) min-w-56 flex-col overflow-hidden p-0',
            // With no row, no message and no search field there is nothing to show.
            'data-empty:[&:not(:has([data-slot=combobox-popup-header],[data-slot$=empty]:not(:empty),[data-slot$=status]:not(:empty)))]:hidden',
            className,
          )}
          {...props}
        >
          <div className="min-h-0 scroll-py-1 overflow-y-auto overscroll-contain has-data-[slot=combobox-popup-header]:scroll-pt-12">
            <AutoHeight>
              <InPopupContext value>{children}</InPopupContext>
            </AutoHeight>
          </div>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

export interface ComboboxListProps extends Omit<ComboboxPrimitive.List.Props, 'className'> {
  className?: string;
}

/** The rows. Pass a function to render one per item that matches. */
function ComboboxList({ className, ...props }: ComboboxListProps) {
  return (
    <div className="relative isolate">
      <ComboboxPrimitive.List data-slot="combobox-list" className={cn('p-1 outline-none data-empty:p-0', className)} /* lint-ok: outline - rows show focus, not the list */ {...props} />
      <Glider match="[data-highlighted]" pace="quick" className="rounded-[calc(var(--radius)*1.4-var(--spacing))] bg-accent" />
    </div>
  );
}

export interface ComboboxItemProps extends Omit<ComboboxPrimitive.Item.Props, 'className'> {
  /** A second line that helps to choose. It is read after the name. */
  description?: ReactNode;
  className?: string;
}

/** One result. The tick draws itself when it is chosen. */
function ComboboxItem({ description, className, children, ...props }: ComboboxItemProps) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn("sn-option pe-8 [&_svg:not([class*='size-'])]:size-4", className)}
      {...props}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2 wrap-anywhere [&_svg:not([class*='text-'])]:text-muted-foreground">
          {children}
        </span>
        {/* The space keeps the two lines two words in the name a screen reader says. */}
        {description ? ' ' : null}
        {description ? (
          <span className="text-xs leading-4 text-muted-foreground [:has(>svg:first-child)~&]:ps-6 in-data-highlighted:text-accent-foreground">
            {description}
          </span>
        ) : null}
      </span>
      <ComboboxPrimitive.ItemIndicator
        keepMounted
        render={(indicatorProps, state) => (
          <span {...indicatorProps} className="absolute inset-e-2.5 flex">
            <AnimatedIcon name="check" active={state.selected} />
          </span>
        )}
      />
    </ComboboxPrimitive.Item>
  );
}

export interface ComboboxGroupProps extends Omit<ComboboxPrimitive.Group.Props, 'className'> {
  className?: string;
}

/** Results that belong together, under a `ComboboxLabel`. */
function ComboboxGroup({ className, ...props }: ComboboxGroupProps) {
  return <ComboboxPrimitive.Group data-slot="combobox-group" className={className} {...props} />;
}

/** Renders the items of the list or group it is in. */
function ComboboxCollection(props: ComboboxPrimitive.Collection.Props) {
  return <ComboboxPrimitive.Collection {...props} />;
}

export interface ComboboxLabelProps extends Omit<ComboboxPrimitive.GroupLabel.Props, 'className'> {
  className?: string;
}

/** Names a `ComboboxGroup`. To name the whole field, use `FieldLabel`. */
function ComboboxLabel({ className, ...props }: ComboboxLabelProps) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-label"
      className={cn('px-2.5 pt-2 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

export interface ComboboxEmptyProps extends Omit<ComboboxPrimitive.Empty.Props, 'className'> {
  className?: string;
}

/** What to say when nothing matches. It is read out on its own. */
function ComboboxEmpty({ className, ...props }: ComboboxEmptyProps) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn('px-3 py-5 text-center text-pretty text-muted-foreground empty:p-0', className)}
      {...props}
    />
  );
}

export interface ComboboxStatusProps extends Omit<ComboboxPrimitive.Status.Props, 'className'> {
  className?: string;
}

/** A line about the list, such as a search in progress. Keep it mounted and change its text. */
function ComboboxStatus({ className, ...props }: ComboboxStatusProps) {
  return (
    <ComboboxPrimitive.Status
      data-slot="combobox-status"
      className={cn('flex items-center gap-2 px-3.5 py-2 text-muted-foreground empty:p-0', className)}
      {...props}
    />
  );
}

export interface ComboboxSeparatorProps extends Omit<ComboboxPrimitive.Separator.Props, 'className'> {
  className?: string;
}

/** Cuts the list between unrelated groups. */
function ComboboxSeparator({ className, ...props }: ComboboxSeparatorProps) {
  return <ComboboxPrimitive.Separator data-slot="combobox-separator" className={cn('sn-slice my-1', className)} {...props} />;
}

export interface ComboboxChipsProps extends Omit<ComboboxPrimitive.Chips.Props, 'className'> {
  /** Goes on the box around the chips. */
  className?: string;
}

/** A field that holds several values as chips, followed by a `ComboboxChipsInput`. */
function ComboboxChips({ className, children, ...props }: ComboboxChipsProps) {
  const list = useListMotion<HTMLDivElement>();
  const ready = useRef(false);
  useEffect(() => {
    ready.current = true;
    // StrictMode runs effects twice. The chips of the first paint stay still in both.
    return () => {
      ready.current = false;
    };
  }, []);
  return (
    <ChipsContext value={ready}>
      <ComboboxPrimitive.InputGroup
        data-slot="combobox-chips-group"
        className={cn('sn-well flex min-h-9 w-full min-w-0 cursor-text items-center p-[3px] text-sm pointer-coarse:text-base', className)}
      >
        <ComboboxPrimitive.Chips
          ref={list}
          data-slot="combobox-chips"
          className="relative isolate flex min-w-0 flex-1 flex-wrap items-center gap-[3px]"
          {...props}
        >
          {children}
        </ComboboxPrimitive.Chips>
      </ComboboxPrimitive.InputGroup>
    </ChipsContext>
  );
}

export interface ComboboxChipProps extends Omit<ComboboxPrimitive.Chip.Props, 'className'> {
  className?: string;
}

/** One chosen value, with a button that takes it away. */
function ComboboxChip({ className, children, ref, ...props }: ComboboxChipProps) {
  const { labels } = useCombobox();
  const ready = use(ChipsContext);
  const element = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const setRef = useMemo(() => mergeRefs(element, ref), [ref]);
  useLayoutEffect(() => {
    const chip = element.current;
    if (!chip || !ready?.current) return;
    // It is cut open from the side it starts on.
    const shut = chip.matches(':dir(rtl)') ? 'inset(0 0 0 100% round 6px)' : 'inset(0 100% 0 0 round 6px)';
    motion(chip, { clipPath: [shut, 'inset(0 0 0 0 round 6px)'] }, { spring: 'move' });
  }, [ready]);
  return (
    <ComboboxPrimitive.Chip
      ref={setRef}
      data-slot="combobox-chip"
      className={cn(
        'sn-focus-inset flex h-7 max-w-full min-w-0 cursor-default items-center gap-1 rounded-md border border-transparent bg-block ps-2 pe-0.5 text-secondary-foreground',
        // The copy of a removed chip leaves underneath the ones that close the gap,
        // and is not cut short by its own rounded-off width.
        'data-ghost:-z-10 data-ghost:*:text-clip',
        className,
      )}
      {...props}
    >
      <span id={`${id}-name`} className="truncate">
        {children}
      </span>
      <ComboboxPrimitive.ChipRemove
        data-slot="combobox-chip-remove"
        aria-labelledby={`${id}-remove ${id}-name`}
        className={cn(iconButton, 'sn-target size-6 rounded-sm [&_svg]:size-3.5')}
      >
        <XIcon aria-hidden="true" />
        <span id={`${id}-remove`} hidden>
          {labels.remove}
        </span>
      </ComboboxPrimitive.ChipRemove>
    </ComboboxPrimitive.Chip>
  );
}

export interface ComboboxChipsInputProps extends Omit<ComboboxPrimitive.Input.Props, 'className' | 'size'> {
  className?: string;
}

/** The text field at the end of the chips. */
function ComboboxChipsInput({ className, ref, ...props }: ComboboxChipsInputProps) {
  const { input } = useCombobox();
  const setRef = useMemo(() => mergeRefs(input, ref), [input, ref]);
  return (
    <ComboboxPrimitive.Input
      ref={setRef}
      data-slot="combobox-input"
      className={cn(
        'h-7 w-0 min-w-24 flex-1 border-0 bg-transparent px-1.5 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed', // lint-ok: outline - the well around it draws the ring
        className,
      )}
      {...props}
    />
  );
}

export {
  ComboboxContext,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
};
