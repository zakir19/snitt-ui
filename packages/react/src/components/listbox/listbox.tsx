'use client';

import { ListboxPreview as ListboxPrimitive } from '@base-ui/react/listbox';
import type { ReactNode, Ref } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';

export interface ListboxProps<Value, Multiple extends boolean | 'opt-in' | undefined = false>
  extends Omit<ListboxPrimitive.Root.Props<Value, Multiple>, 'orientation' | 'children'> {
  /** Sends the chosen values with the surrounding form under this name. */
  name?: string;
  /** Goes on the box around the rows, so it sets width and height. */
  className?: string;
  /** Names the list for screen readers. Use this or `aria-labelledby`. */
  'aria-label'?: string;
  /** The id of a visible heading that names the list. */
  'aria-labelledby'?: string;
  /** The id of a hint that is read after the name. */
  'aria-describedby'?: string;
  /** The id of the list itself. */
  id?: string;
  /** The box around the rows. */
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

/** What a value is sent to the server as. */
function serialize(value: unknown): string {
  if (value && typeof value === 'object') return 'value' in value ? String(value.value) : JSON.stringify(value);
  return String(value);
}

/**
 * A list that is always on screen, for picking one value or several. Chosen rows
 * that touch join into one block; a row on its own comes loose.
 */
function Listbox<Value, Multiple extends boolean | 'opt-in' | undefined = false>({
  name,
  className,
  children,
  value,
  defaultValue,
  onValueChange,
  multiple,
  ref,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...props
}: ListboxProps<Value, Multiple>) {
  type Current = ListboxPrimitive.Root.Props<Value, Multiple>['value'];
  const [current, setCurrent] = useControllableState<Current>({
    value,
    defaultValue: defaultValue ?? ((multiple ? [] : null) as Current),
  });
  const chosen: unknown[] = Array.isArray(current) ? current : current == null ? [] : [current];
  return (
    <ListboxPrimitive.Root<Value, Multiple>
      {...props}
      multiple={multiple}
      value={current}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setCurrent(next as Current);
      }}
    >
      <ListboxPrimitive.List
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        data-slot="listbox"
        className={cn(
          'flex max-h-72 w-full min-w-0 scroll-py-1 flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-xl border border-input bg-card p-1 text-sm text-card-foreground data-disabled:border-border data-disabled:bg-muted',
          className,
        )}
      >
        {children}
      </ListboxPrimitive.List>
      {name ? chosen.map((item) => <input key={serialize(item)} type="hidden" name={name} value={serialize(item)} disabled={props.disabled} />) : null}
    </ListboxPrimitive.Root>
  );
}

// The corners are the state: every corner of a lone chosen row rounds off, and
// where two chosen rows meet they stay tight, as at any other cut.
const itemStyles = [
  'sn-option sn-focus-inset shrink-0 cursor-pointer rounded-md',
  '[transition:border-radius_var(--spring-loose),background-color_120ms_ease,scale_var(--spring-pop)] motion-reduce:[transition:background-color_120ms_ease]',
  'not-data-disabled:active:scale-[0.98] motion-reduce:not-data-disabled:active:scale-100',
  'not-data-selected:not-data-disabled:hover:bg-accent',
  'data-selected:rounded-loose data-selected:bg-primary data-selected:text-primary-foreground',
  '[[data-selected]+&[data-selected]]:rounded-t-cut [&[data-selected]:has(+[data-selected])]:rounded-b-cut',
  'data-selected:data-highlighted:bg-primary-hover data-selected:data-highlighted:text-primary-foreground data-selected:not-data-disabled:hover:bg-primary-hover',
  'forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:forced-color-adjust-none forced-colors:data-selected:**:text-inherit',
  // The fill behind a highlighted or hovered chosen row weighs more, so these say it again.
  'forced-colors:data-selected:data-highlighted:bg-[Highlight] forced-colors:data-selected:not-data-disabled:hover:bg-[Highlight]',
  'forced-colors:not-data-selected:data-highlighted:bg-transparent forced-colors:not-data-selected:data-highlighted:text-[CanvasText]',
];

export interface ListboxItemProps extends Omit<ListboxPrimitive.Item.Props, 'className'> {
  /** A second line that helps to choose. It is read after the name. */
  description?: ReactNode;
  className?: string;
}

/** One row. The tick draws itself when the row is chosen. */
function ListboxItem({ description, className, children, ...props }: ListboxItemProps) {
  return (
    <ListboxPrimitive.Item data-slot="listbox-item" className={cn(itemStyles, "pe-8 [&_svg:not([class*='size-'])]:size-4", className)} {...props}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2 wrap-anywhere">{children}</span>
        {description ? ' ' : null}
        {description ? (
          <span className="text-xs leading-4 text-muted-foreground [:has(>svg:first-child)~&]:ps-6 in-data-highlighted:text-accent-foreground in-data-selected:text-primary-foreground">
            {description}
          </span>
        ) : null}
      </span>
      <ListboxPrimitive.ItemIndicator
        keepMounted
        render={(indicatorProps, state) => (
          <span {...indicatorProps} className="absolute inset-e-2.5 flex">
            <AnimatedIcon name="check" active={state.selected} />
          </span>
        )}
      />
    </ListboxPrimitive.Item>
  );
}

export interface ListboxGroupProps extends Omit<ListboxPrimitive.Group.Props, 'className'> {
  className?: string;
}

/** Rows that belong together, under a `ListboxLabel`. */
function ListboxGroup({ className, ...props }: ListboxGroupProps) {
  return <ListboxPrimitive.Group data-slot="listbox-group" className={cn('flex flex-col gap-0.5', className)} {...props} />;
}

export interface ListboxLabelProps extends Omit<ListboxPrimitive.GroupLabel.Props, 'className'> {
  className?: string;
}

/** Names a `ListboxGroup`. To name the whole list, use `aria-labelledby`. */
function ListboxLabel({ className, ...props }: ListboxLabelProps) {
  return (
    <ListboxPrimitive.GroupLabel
      data-slot="listbox-label"
      className={cn('cursor-default px-2.5 pt-2 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  );
}

export { Listbox, ListboxGroup, ListboxItem, ListboxLabel };
