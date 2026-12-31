'use client';

import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete';
import { createContext, use, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import {
  ComboboxCollection,
  ComboboxContent,
  ComboboxContext,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  type ComboboxContentProps,
  type ComboboxEmptyProps,
  type ComboboxGroupProps,
  type ComboboxInputProps,
  type ComboboxLabelProps,
  type ComboboxLabels,
  type ComboboxListProps,
  type ComboboxSeparatorProps,
  type ComboboxStatusProps,
} from '../combobox/combobox.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { clear: 'Clear', open: 'Show suggestions' };

/** What is in the field, so rows can mark the part that was typed. */
const QueryContext = createContext('');

/** True for a press with a mouse, finger or pen. What the keyboard does stays instant. */
const isPointerPress = (event: Event): boolean => 'detail' in event && Number(event.detail) > 0;

/** How many pixels of the field the text takes, in the field's own font. */
function widthOf(text: string, input: HTMLInputElement): number {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return 0;
  const style = getComputedStyle(input);
  pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return Math.min(input.clientWidth, pen.measureText(text).width);
}

/**
 * What was typed stays where it is and the rest of the suggestion is wiped in
 * after it, from the caret onwards.
 */
function complete(input: HTMLInputElement | null, typed: string): void {
  if (!input) return;
  requestAnimationFrame(() => {
    const kept = input.value.toLowerCase().startsWith(typed.toLowerCase()) ? widthOf(typed, input) : 0;
    const hidden = `${Math.max(0, input.clientWidth - kept)}px`;
    const shut = input.matches(':dir(rtl)') ? `inset(0 0 0 ${hidden})` : `inset(0 ${hidden} 0 0)`;
    motion(input, { clipPath: [shut, 'inset(0 0 0 0)'] }, { spring: 'settle' });
  });
}

export interface AutocompleteProps<Item> extends Omit<AutocompletePrimitive.Root.Props<Item>, 'items'> {
  /** The suggestions, or groups with their own `items`. They are narrowed as people type. */
  items?: readonly Item[] | readonly { items: readonly Item[] }[];
  /** Replaces the built-in names of the clear and open buttons. */
  labels?: Partial<Pick<ComboboxLabels, 'clear' | 'open'>>;
}

export interface AutocompleteInputProps extends ComboboxInputProps {}
export interface AutocompleteContentProps extends ComboboxContentProps {}
export interface AutocompleteListProps extends ComboboxListProps {}
export interface AutocompleteGroupProps extends ComboboxGroupProps {}
export interface AutocompleteLabelProps extends ComboboxLabelProps {}
export interface AutocompleteEmptyProps extends ComboboxEmptyProps {}
export interface AutocompleteStatusProps extends ComboboxStatusProps {}
export interface AutocompleteSeparatorProps extends ComboboxSeparatorProps {}

/** A field for free text with suggestions. The value is whatever is in the field. */
function Autocomplete<Item>({ labels, value, defaultValue, onValueChange, ...props }: AutocompleteProps<Item>) {
  const input = useRef<HTMLInputElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const text = useLabels('autocomplete', defaultLabels, labels);
  const context = useMemo(
    () => ({ input, trigger, labels: { ...text, remove: '', added: '', removed: '' }, locked: Boolean(props.disabled || props.readOnly) }),
    [text, props.disabled, props.readOnly],
  );
  const [inner, setInner] = useState(() => String(defaultValue ?? ''));
  const query = value === undefined ? inner : String(value);
  // A picked suggestion becomes the whole value. The rows that are on their way
  // out keep marking what was typed, or they would all turn bold as they leave.
  const [typed, setTyped] = useState<string | null>(null);

  return (
    <ComboboxContext value={context}>
      <QueryContext value={typed ?? query}>
        <AutocompletePrimitive.Root
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- flat and grouped items are separate overloads there
          {...(props as unknown as AutocompletePrimitive.Root.Props<any>)}
          value={value}
          defaultValue={defaultValue}
          onOpenChange={(open, details) => {
            props.onOpenChange?.(open, details);
            if (open && !details.isCanceled) setTyped(null);
          }}
          onValueChange={(next, details) => {
            onValueChange?.(next, details);
            if (details.isCanceled) return;
            setInner(next);
            setTyped(details.reason === 'item-press' ? query : null);
            if (details.reason === 'item-press' && isPointerPress(details.event)) complete(input.current, query);
          }}
        />
      </QueryContext>
    </ComboboxContext>
  );
}

/**
 * The field people type in. Children sit before the text, for a search icon.
 * It has no chevron unless you ask for one, because any text is allowed.
 */
function AutocompleteInput({ showTrigger = false, ...props }: AutocompleteInputProps) {
  return <ComboboxInput showTrigger={showTrigger} {...props} />;
}

/** The popup with the suggestions. */
function AutocompleteContent(props: AutocompleteContentProps) {
  return <ComboboxContent data-slot="autocomplete-content" {...props} />;
}

/** The rows. Pass a function to render one per suggestion. */
function AutocompleteList(props: AutocompleteListProps) {
  return <ComboboxList data-slot="autocomplete-list" {...props} />;
}

/** The text with the typed part in bold, so it shows why a row is there. */
function mark(text: string, query: string): ReactNode {
  const needle = query.trim().toLowerCase();
  const at = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span data-slot="autocomplete-match" className="font-semibold">
        {text.slice(at, at + needle.length)}
      </span>
      {text.slice(at + needle.length)}
    </>
  );
}

export interface AutocompleteItemProps extends Omit<AutocompletePrimitive.Item.Props, 'className'> {
  /** A second line that helps to choose. It is read after the name. */
  description?: ReactNode;
  className?: string;
}

/** One suggestion. When its content is plain text, what was typed is marked in it. */
function AutocompleteItem({ description, className, children, ...props }: AutocompleteItemProps) {
  const query = use(QueryContext);
  return (
    <AutocompletePrimitive.Item
      data-slot="autocomplete-item"
      className={cn("sn-option [&_svg:not([class*='size-'])]:size-4", className)}
      {...props}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2 wrap-anywhere [&_svg:not([class*='text-'])]:text-muted-foreground">
          {/* One box for the text, so the marked part does not become a column of its own. */}
          {typeof children === 'string' ? <span>{mark(children, query)}</span> : children}
        </span>
        {/* The space keeps the two lines two words in the name a screen reader says. */}
        {description ? ' ' : null}
        {description ? (
          <span className="text-xs leading-4 text-muted-foreground [:has(>svg:first-child)~&]:ps-6 in-data-highlighted:text-accent-foreground">
            {description}
          </span>
        ) : null}
      </span>
    </AutocompletePrimitive.Item>
  );
}

/** Suggestions that belong together, under an `AutocompleteLabel`. */
function AutocompleteGroup(props: AutocompleteGroupProps) {
  return <ComboboxGroup data-slot="autocomplete-group" {...props} />;
}

/** Renders the items of the group it is in. */
function AutocompleteCollection(props: AutocompletePrimitive.Collection.Props) {
  return <ComboboxCollection {...props} />;
}

/** Names an `AutocompleteGroup`. To name the whole field, use `FieldLabel`. */
function AutocompleteLabel(props: AutocompleteLabelProps) {
  return <ComboboxLabel data-slot="autocomplete-label" {...props} />;
}

/** What to say when there is no suggestion. Leave it out to close quietly. */
function AutocompleteEmpty(props: AutocompleteEmptyProps) {
  return <ComboboxEmpty data-slot="autocomplete-empty" {...props} />;
}

/** A line about the list, such as a search in progress. It is announced when it changes. */
function AutocompleteStatus(props: AutocompleteStatusProps) {
  return <ComboboxStatus data-slot="autocomplete-status" {...props} />;
}

/** Cuts the list between unrelated groups. */
function AutocompleteSeparator(props: AutocompleteSeparatorProps) {
  return <ComboboxSeparator data-slot="autocomplete-separator" {...props} />;
}

export {
  Autocomplete,
  AutocompleteCollection,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteLabel,
  AutocompleteList,
  AutocompleteSeparator,
  AutocompleteStatus,
};
