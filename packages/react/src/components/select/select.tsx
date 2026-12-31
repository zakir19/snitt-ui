'use client';

import { Select as SelectPrimitive } from '@base-ui/react/select';
import { cva } from 'class-variance-authority';
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { createContext, use, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';

export type SelectSize = 'sm' | 'default' | 'lg';

// 16px text on touch screens, so the trigger matches the fields around it.
const triggerVariants = cva(
  'sn-well sn-target relative flex w-full min-w-0 cursor-pointer items-center gap-2 text-start text-sm select-none not-data-disabled:hover:bg-accent data-disabled:cursor-not-allowed pointer-coarse:text-base',
  {
    variants: {
      size: {
        sm: 'h-8 rounded-md ps-2.5 pe-2',
        default: 'h-9 ps-3 pe-2.5',
        lg: 'h-11 ps-3.5 pe-3 text-base',
      } satisfies Record<SelectSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

interface SelectContextValue {
  multiple: boolean;
  trigger: RefObject<HTMLButtonElement | null>;
}

const SelectContext = createContext<SelectContextValue | null>(null);

function useSelect(): SelectContextValue {
  const context = use(SelectContext);
  if (!context) throw new Error('Select parts have to be inside a Select.');
  return context;
}

/**
 * Tells the popup where the trigger lies inside it, for `snitt-unfold-over`.
 * With a picked row, also how far that row has to travel to land on the trigger.
 */
function measureFold(popup: HTMLElement, trigger: HTMLElement, picked?: Element | null): void {
  if (popup.dataset.side !== 'none') return;
  const from = trigger.getBoundingClientRect();
  const to = popup.getBoundingClientRect();
  const row = picked?.getBoundingClientRect();
  const shift = row ? from.top + from.height / 2 - (row.top + row.height / 2) : 0;
  const sides = {
    top: from.top - shift - to.top,
    right: to.right - from.right,
    bottom: to.bottom - (from.bottom - shift),
    left: from.left - to.left,
  };
  for (const [side, distance] of Object.entries(sides)) popup.style.setProperty(`--pick-${side}`, `${Math.max(0, distance)}px`);
  popup.style.setProperty('--pick-shift', `${shift}px`);
  // A row that travels stays solid until the value below it has finished rolling in.
  popup.style.setProperty('--pick-wait', shift ? '110ms' : '60ms');
}

/** Holds the chosen value and the open state. Pass `items` so the trigger shows labels instead of raw values. */
function Select<Value, Multiple extends boolean | undefined = false>({
  multiple,
  onOpenChange,
  ...props
}: SelectPrimitive.Root.Props<Value, Multiple>) {
  const trigger = useRef<HTMLButtonElement | null>(null);
  const context = useMemo(() => ({ multiple: multiple === true, trigger }), [multiple]);
  return (
    <SelectContext value={context}>
      <SelectPrimitive.Root<Value, Multiple>
        multiple={multiple}
        onOpenChange={(open, details) => {
          onOpenChange?.(open, details);
          // The list may have scrolled or grown since it opened, so measure again on the way out.
          const popup = document.getElementById(`${trigger.current?.getAttribute('aria-controls')}`)?.closest<HTMLElement>('[data-slot=select-content]');
          if (open || details.isCanceled || !popup || !trigger.current) return;
          const { target } = details.event;
          const picked = details.reason === 'item-press' && target instanceof Element ? target.closest('[data-slot=select-item]') : null;
          measureFold(popup, trigger.current, picked);
        }}
        {...props}
      />
    </SelectContext>
  );
}

export interface SelectTriggerProps extends Omit<SelectPrimitive.Trigger.Props, 'className'> {
  /**
   * Height of the field. Match it to the inputs and buttons on the same row.
   * @default 'default'
   */
  size?: SelectSize;
  className?: string;
}

/** The field that shows the value and opens the list. */
function SelectTrigger({ size, className, children, ref, ...props }: SelectTriggerProps) {
  const { trigger } = useSelect();
  const setRef = useMemo(() => mergeRefs(trigger, ref), [ref, trigger]);
  return (
    <SelectPrimitive.Trigger ref={setRef} data-slot="select-trigger" className={cn(triggerVariants({ size }), className)} {...props}>
      {children}
      <SelectPrimitive.Icon
        render={(iconProps, state) => (
          <span {...iconProps} className="ms-auto flex shrink-0 text-muted-foreground">
            <AnimatedIcon name="chevron" active={state.open} />
          </span>
        )}
      />
    </SelectPrimitive.Trigger>
  );
}

export interface SelectValueProps extends Omit<SelectPrimitive.Value.Props, 'className'> {
  /**
   * With `multiple`, list at most this many names. Beyond it the trigger shows a
   * count, such as “3 selected”. `0` always shows the count.
   */
  limit?: number;
  /** Replaces the built-in text for the count. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

const defaultLabels = defineLabels({ selected: { other: '{count} selected' } });

/** The chosen value inside the trigger. A new one rolls in while the old one leaves. */
function SelectValue({ limit, labels, className, ...props }: SelectValueProps) {
  const text = useLabels('select', defaultLabels, labels);
  const locale = useLocale();
  return (
    <SelectPrimitive.Value
      {...props}
      render={({ children, ...valueProps }, state) => {
        const many = Array.isArray(state.value) && state.value.length > 0 && limit !== undefined && state.value.length > limit;
        const content = many ? fillLabel(locale, text.selected, { count: (state.value as unknown[]).length }) : children;
        const key = many ? String(content) : state.placeholder ? '' : JSON.stringify(state.value);
        return (
          <span
            {...valueProps}
            data-slot="select-value"
            className={cn('flex min-w-0 flex-1 data-placeholder:text-muted-foreground', className)}
          >
            {/* The box keeps the width of the field. Were it to follow the text, a
                long value giving way to a short one would be cut off on the way. */}
            <Swap value={key} className="min-w-0 flex-1 *:min-w-0">
              <span className="truncate">{content}</span>
            </Swap>
          </span>
        );
      }}
    />
  );
}

const arrowStyles =
  'absolute inset-x-0 z-10 flex h-6 cursor-default items-center justify-center bg-popover text-muted-foreground [&_svg]:size-4';

export interface SelectScrollUpButtonProps extends Omit<SelectPrimitive.ScrollUpArrow.Props, 'className'> {
  className?: string;
}

/** Scrolls up while the pointer rests on it. It is part of `SelectContent` already. */
function SelectScrollUpButton({ className, ...props }: SelectScrollUpButtonProps) {
  return (
    <SelectPrimitive.ScrollUpArrow data-slot="select-scroll-up-button" className={cn(arrowStyles, 'top-0 rounded-t-[inherit]', className)} {...props}>
      <ChevronUpIcon aria-hidden="true" />
    </SelectPrimitive.ScrollUpArrow>
  );
}

export interface SelectScrollDownButtonProps extends Omit<SelectPrimitive.ScrollDownArrow.Props, 'className'> {
  className?: string;
}

/** Scrolls down while the pointer rests on it. It is part of `SelectContent` already. */
function SelectScrollDownButton({ className, ...props }: SelectScrollDownButtonProps) {
  return (
    <SelectPrimitive.ScrollDownArrow data-slot="select-scroll-down-button" className={cn(arrowStyles, 'bottom-0 rounded-b-[inherit]', className)} {...props}>
      <ChevronDownIcon aria-hidden="true" />
    </SelectPrimitive.ScrollDownArrow>
  );
}

export interface SelectContentProps
  extends
    Omit<SelectPrimitive.Popup.Props, 'className'>,
    Pick<SelectPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset' | 'alignItemWithTrigger'> {
  className?: string;
}

/**
 * The list. With a mouse it opens with the chosen row lying over the trigger, so
 * the value never moves. On touch, and with `multiple`, it opens below.
 */
function SelectContent({
  align = 'start',
  alignOffset,
  side = 'bottom',
  sideOffset = 6,
  alignItemWithTrigger,
  className,
  children,
  ref,
  ...props
}: SelectContentProps) {
  const { multiple, trigger } = useSelect();
  const setRef = useMemo(
    () =>
      mergeRefs(ref, (node: HTMLDivElement | null) => {
        const positioner = node?.parentElement;
        if (!node || !positioner) return undefined;
        // Base UI places the popup by writing styles on the positioner. Measure the
        // moment it has, which is before the first frame is painted.
        const measure = (): void => {
          if (trigger.current && node.hasAttribute('data-starting-style')) measureFold(node, trigger.current);
        };
        const observer = new MutationObserver(measure);
        observer.observe(positioner, { attributes: true, attributeFilter: ['style', 'data-side'] });
        measure();
        return () => observer.disconnect();
      }),
    [ref, trigger],
  );
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        alignItemWithTrigger={alignItemWithTrigger ?? !multiple}
        collisionPadding={8}
        className="z-50 outline-none" // lint-ok: outline - the positioner is never focused, its list is
      >
        <SelectPrimitive.Popup
          ref={setRef}
          data-slot="select-content"
          className={cn(
            'sn-popup sn-unfold snitt-unfold-over relative flex max-h-[min(24rem,var(--available-height))] min-w-(--anchor-width) flex-col overflow-hidden p-0 data-[side=none]:max-h-none data-[side=none]:min-w-[calc(var(--anchor-width)+var(--spacing))]',
            className,
          )}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List className="min-h-0 flex-1 scroll-py-6 overflow-y-auto p-1 outline-none" /* lint-ok: outline - rows show focus, not the list */>
            {/* The highlight needs a box as tall as all the rows, which the scrolling list is not. */}
            <div className="relative isolate">
              {children}
              <Glider match="[data-highlighted]" pace="quick" className="rounded-[calc(var(--radius)*1.4-var(--spacing))] bg-accent" />
            </div>
          </SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

export interface SelectItemProps extends Omit<SelectPrimitive.Item.Props, 'className'> {
  /** A second line that helps to choose. It is read after the name. */
  description?: ReactNode;
  className?: string;
}

/** One choice. Put an icon before the text if it helps to tell rows apart. */
function SelectItem({ description, className, children, ...props }: SelectItemProps) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "sn-option pe-8 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <SelectPrimitive.ItemText
          className="flex min-w-0 items-center gap-2 wrap-anywhere [&_svg]:text-muted-foreground"
        >
          {children}
        </SelectPrimitive.ItemText>
        {/* The second line is part of the name, so every screen reader says it
            and what is read matches what is seen. The space keeps two words apart. */}
        {description ? ' ' : null}
        {description ? (
          <span className="text-xs leading-4 text-muted-foreground [:has(>svg:first-child)~&]:ps-6 in-data-highlighted:text-accent-foreground">
            {description}
          </span>
        ) : null}
      </span>
      <SelectPrimitive.ItemIndicator
        keepMounted
        render={(indicatorProps, state) => (
          <span {...indicatorProps} className="absolute inset-e-2.5 flex">
            <AnimatedIcon name="check" active={state.selected} />
          </span>
        )}
      />
    </SelectPrimitive.Item>
  );
}

export interface SelectGroupProps extends Omit<SelectPrimitive.Group.Props, 'className'> {
  className?: string;
}

/** Rows that belong together, under a `SelectLabel`. */
function SelectGroup({ className, ...props }: SelectGroupProps) {
  return <SelectPrimitive.Group data-slot="select-group" className={className} {...props} />;
}

export interface SelectLabelProps extends Omit<SelectPrimitive.GroupLabel.Props, 'className'> {
  className?: string;
}

/** Names a `SelectGroup`. To name the whole field, use `FieldLabel`. */
function SelectLabel({ className, ...props }: SelectLabelProps) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn('px-2.5 pt-2 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

export interface SelectSeparatorProps extends Omit<SelectPrimitive.Separator.Props, 'className'> {
  className?: string;
}

/** Cuts the list between unrelated groups. */
function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn('sn-slice -mx-1 my-1', className)} {...props} />;
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
