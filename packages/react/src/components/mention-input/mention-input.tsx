'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { useEffect, type ComponentProps, type CSSProperties, type ReactNode, type Ref } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import {
  useMentionInput,
  type MentionInputOptions,
  type MentionInputState,
  type MentionLabels,
} from './use-mention-input.ts';

// The box and its mirror must wrap at the same places, so they share these.
const TEXT = 'px-3 py-[7px] text-sm leading-5 whitespace-pre-wrap wrap-break-word pointer-coarse:text-base';

export interface MentionHighlightsProps extends ComponentProps<'div'> {
  /** What `useMentionInput` returned. */
  state: MentionInputState;
}

/**
 * The tint behind each mention. It is a copy of the text with invisible ink,
 * so it needs the same font, padding and width as the textarea above it.
 */
function MentionHighlights({ state, className, ...props }: MentionHighlightsProps) {
  const { mirrorRef, textareaProps, text, mentions } = state;
  const field = textareaProps.ref;

  // Not a layout effect: the textarea comes after this element, so its ref is not there yet.
  useEffect(() => {
    const mirror = mirrorRef.current;
    const textarea = field.current;
    if (!mirror || !textarea) return;
    const follow = (): void => {
      Object.assign(mirror.style, {
        top: `${textarea.offsetTop + textarea.clientTop}px`,
        left: `${textarea.offsetLeft + textarea.clientLeft}px`,
        // The client size leaves out a scrollbar, which the text wraps around.
        width: `${textarea.clientWidth}px`,
        height: `${textarea.clientHeight}px`,
      });
      mirror.scrollTop = textarea.scrollTop;
    };
    follow();
    const size = new ResizeObserver(follow);
    size.observe(textarea);
    textarea.addEventListener('scroll', follow);
    return () => {
      size.disconnect();
      textarea.removeEventListener('scroll', follow);
    };
  });

  const pieces: ReactNode[] = [];
  let read = 0;
  for (const mention of mentions) {
    pieces.push(text.slice(read, mention.start));
    pieces.push(
      <span
        key={mention.start}
        data-slot="mention-input-mention"
        data-at={mention.start}
        data-id={mention.id}
        // A shadow widens the tint without moving a letter.
        className="rounded-sm bg-primary-soft box-decoration-clone shadow-[0_0_0_1px_var(--color-primary-soft)] forced-colors:outline forced-colors:outline-[CanvasText]"
      >
        {text.slice(mention.start, mention.end)}
      </span>,
    );
    read = mention.end;
  }
  pieces.push(`${text.slice(read)}\u200B`);

  return (
    <div
      ref={mirrorRef}
      aria-hidden="true"
      dir="auto"
      data-slot="mention-input-highlights"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden text-transparent select-none forced-color-adjust-none', TEXT, className)}
      {...props}
    >
      {pieces}
    </div>
  );
}

export interface MentionListProps extends Omit<PopoverPrimitive.Popup.Props, 'className' | 'children'> {
  /** What `useMentionInput` returned. */
  state: MentionInputState;
  /** Your own row content, in place of the label and description. */
  renderItem?: (item: MentionInputState['list']['items'][number]) => ReactNode;
  className?: string;
}

/** The list that opens at the caret. Focus stays in the text. */
function MentionList({ state, renderItem, className, ...props }: MentionListProps) {
  const { list, labels, textareaProps } = state;
  const { id, open, items, active, status, anchor } = list;

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next, details) => {
        if (next || details.event.target === textareaProps.ref.current) return;
        list.dismiss();
      }}
    >
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          anchor={anchor}
          side="bottom"
          align="start"
          sideOffset={6}
          // The trigger lines up with the start of the row's text.
          alignOffset={-14}
          collisionPadding={8}
          className="z-50"
        >
          {/* Typing opened it, so it is there at once. */}
          <PopoverPrimitive.Popup
            role="presentation"
            initialFocus={false}
            finalFocus={false}
            data-slot="mention-input-list"
            className={cn('w-64 max-w-(--available-width) sn-popup overflow-hidden p-0', className)}
            // Keeps the caret in the text.
            onPointerDown={(event) => event.preventDefault()}
            {...props}
          >
            <div
              id={id}
              role="listbox"
              aria-label={list.label}
              aria-busy={status === 'loading' || undefined}
              className="relative isolate max-h-[min(15rem,var(--available-height))] overflow-y-auto overscroll-contain p-1 empty:hidden"
            >
              {items.map((item, index) => (
                <div
                  key={item.id}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  aria-disabled={item.disabled || undefined}
                  data-highlighted={index === active ? '' : undefined}
                  data-disabled={item.disabled ? '' : undefined}
                  className="sn-option"
                  onPointerMove={() => {
                    if (!item.disabled) list.setActive(index);
                  }}
                  onClick={() => list.choose(index)}
                >
                  {renderItem ? (
                    renderItem(item)
                  ) : (
                    <>
                      {item.icon}
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate font-medium">{item.label}</span>
                        {item.description ? <span className="truncate text-xs text-muted-foreground">{item.description}</span> : null}
                      </span>
                    </>
                  )}
                </div>
              ))}
              {items.length ? <Glider match="[data-highlighted]" pace="quick" className="rounded-[calc(var(--radius)*1.4-var(--spacing))] bg-accent" /> : null}
            </div>
            {!items.length ? (
              <p data-slot="mention-input-status" className="flex items-center gap-2 px-3.5 py-2.5 text-muted-foreground">
                {status === 'loading' ? <Spinner label="" /> : null}
                {status === 'loading' ? labels.loading : status === 'failed' ? labels.failed : labels.none}
              </p>
            ) : null}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export interface MentionInputProps
  extends Omit<ComponentProps<'textarea'>, 'value' | 'defaultValue' | 'children' | 'className' | 'rows' | 'ref'>,
    Pick<MentionInputOptions, 'triggers' | 'value' | 'defaultValue' | 'onValueChange' | 'limit'> {
  /** The textarea. */
  ref?: Ref<HTMLTextAreaElement>;
  /**
   * The height it starts at, in lines of text.
   * @default 2
   */
  minRows?: number;
  /**
   * It grows with its text up to this many lines, then scrolls.
   * @default 8
   */
  maxRows?: number;
  /** Your own row content in the list. */
  renderItem?: MentionListProps['renderItem'];
  /** Translations of the built-in texts. */
  labels?: Partial<MentionLabels>;
  /** Goes on the box. */
  className?: string;
}

/** A text box where `@`, `#` or `/` opens a list, and what you pick stays in one piece. */
function MentionInput({
  triggers,
  value,
  defaultValue,
  onValueChange,
  limit,
  minRows = 2,
  maxRows = 8,
  renderItem,
  labels,
  className,
  name,
  disabled,
  readOnly,
  ref,
  onChange,
  onKeyDown,
  onSelect,
  onFocus,
  onBlur,
  onPaste,
  onCopy,
  onCut,
  onCompositionEnd,
  style,
  ...props
}: MentionInputProps) {
  const state = useMentionInput({ triggers, value, defaultValue, onValueChange, limit, disabled, readOnly, labels });
  const own = state.textareaProps;

  return (
    <div
      data-slot="mention-input"
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      className={cn(
        'relative isolate w-full min-w-0 sn-well has-[textarea:disabled]:cursor-not-allowed has-[textarea:disabled]:border-border has-[textarea:disabled]:bg-muted',
        className,
      )}
      style={{ '--min-rows': minRows, '--max-rows': Math.max(minRows, maxRows), ...style } as CSSProperties}
    >
      <MentionHighlights state={state} />
      <FieldPrimitive.Control
        data-slot="mention-input-textarea"
        render={<textarea rows={minRows} />}
        disabled={disabled}
        readOnly={readOnly}
        dir="auto"
        className={cn(
          'relative z-1 block max-h-[calc(var(--max-rows)*1lh+14px)] min-h-[calc(var(--min-rows)*1lh+14px)] w-full min-w-0 resize-none field-sizing-content bg-transparent placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:text-muted-foreground', // lint-ok: outline - the box around it draws the ring
          TEXT,
        )}
        {...(props as FieldPrimitive.Control.Props)}
        {...(own as unknown as FieldPrimitive.Control.Props)}
        ref={mergeRefs(own.ref, ref) as Ref<HTMLInputElement>}
        {...({
          onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
            onChange?.(event);
            own.onChange(event);
          },
          onKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
            onKeyDown?.(event);
            own.onKeyDown(event);
          },
          onSelect: (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
            onSelect?.(event);
            own.onSelect(event);
          },
          onFocus: (event: React.FocusEvent<HTMLTextAreaElement>) => {
            onFocus?.(event);
            own.onFocus(event);
          },
          onBlur: (event: React.FocusEvent<HTMLTextAreaElement>) => {
            onBlur?.(event);
            own.onBlur();
          },
          onPaste: (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
            onPaste?.(event);
            own.onPaste(event);
          },
          onCopy: (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
            onCopy?.(event);
            own.onCopy(event);
          },
          onCut: (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
            onCut?.(event);
            own.onCut(event);
          },
          onCompositionEnd: (event: React.CompositionEvent<HTMLTextAreaElement>) => {
            onCompositionEnd?.(event);
            own.onCompositionEnd(event);
          },
        } as unknown as FieldPrimitive.Control.Props)}
      />
      {name ? <input type="hidden" name={name} value={state.value} disabled={disabled} form={props.form} /> : null}
      <MentionList state={state} renderItem={renderItem} />
    </div>
  );
}

export { MentionHighlights, MentionInput, MentionList };
export { applyEdit, parseMentions, replaceRange, serializeMentions, type Mention, type MentionText } from './mention-text.ts';
export {
  mentionLabels,
  useMentionInput,
  type MentionInputOptions,
  type MentionInputState,
  type MentionItem,
  type MentionLabels,
  type MentionTrigger,
} from './use-mention-input.ts';
