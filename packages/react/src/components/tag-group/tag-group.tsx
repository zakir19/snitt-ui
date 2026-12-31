'use client';

import { Toggle } from '@base-ui/react/toggle';
import { Toolbar } from '@base-ui/react/toolbar';
import { XIcon } from 'lucide-react';
import {
  Children,
  createContext,
  use,
  useEffect,
  useId,
  useLayoutEffect, useMemo,
  useRef,
  type ComponentProps,
  type KeyboardEvent,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type TagSelectionMode = 'none' | 'single' | 'multiple';

const defaultLabels = defineLabels({
  remove: 'Remove {name}',
  removed: '{name} removed',
  removeHint: 'Press Delete to remove {name}',
});

interface TagGroupContextValue {
  selectionMode: TagSelectionMode;
  selected: readonly string[];
  toggle: (value: string) => void;
  remove?: (value: string, name: string) => void;
  labels: typeof defaultLabels;
  disabled: boolean;
  interactive: boolean;
}

const TagGroupContext = createContext<TagGroupContextValue | null>(null);

/** Tags that are really there, not the copies of ones on their way out. */
const tagsIn = (group: HTMLElement): HTMLElement[] =>
  [...group.querySelectorAll<HTMLElement>(':scope > [data-slot=tag]:not([data-ghost])')];

const targetIn = (tag: HTMLElement | undefined): HTMLElement | null =>
  tag?.querySelector<HTMLElement>('[data-tag-target]') ?? null;

export interface TagGroupProps extends Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue'> {
  /**
   * `single` or `multiple` turns the tags into filters that can be on or off.
   * @default 'none'
   */
  selectionMode?: TagSelectionMode;
  /** The values of the tags that are on, when you own them. */
  value?: string[];
  /**
   * The values that are on at first.
   * @default []
   */
  defaultValue?: string[];
  /** Called with every value that is on. */
  onValueChange?: (value: string[]) => void;
  /** Lets every tag be removed. Take the value out of your list here. */
  onRemove?: (value: string) => void;
  /**
   * Turns every tag off.
   * @default false
   */
  disabled?: boolean;
  /** Your translations of “Remove {name}”, “{name} removed” and “Press Delete to remove {name}”. */
  labels?: Partial<typeof defaultLabels>;
}

/** A row of short labels that can be removed, or picked as filters. */
function TagGroup({
  selectionMode = 'none',
  value,
  defaultValue = [],
  onValueChange,
  onRemove,
  disabled = false,
  labels,
  className,
  children,
  ref,
  onKeyDown,
  ...props
}: TagGroupProps) {
  const text = useLabels('tag-group', defaultLabels, labels);
  const locale = useLocale();
  const [selected, setSelected] = useControllableState<string[]>({ value, defaultValue, onChange: onValueChange });
  const interactive = selectionMode !== 'none' || onRemove !== undefined;
  const list = useListMotion<HTMLDivElement>();
  const root = useRef<HTMLDivElement | null>(null);
  const pending = useRef<{ value: string; name: string; next?: string } | null>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // Focus must not fall to the top of the page when the tag under it goes.
  useLayoutEffect(() => {
    const group = root.current;
    const gone = pending.current;
    if (!group || !gone) return;
    const tags = tagsIn(group);
    if (tags.some((tag) => tag.dataset.value === gone.value)) return;
    pending.current = null;
    announce(fillLabel(locale, text.removed, { name: gone.name }));
    const active = document.activeElement;
    if (active && active !== document.body && !group.contains(active)) return;
    const next = targetIn(tags.find((tag) => tag.dataset.value === gone.next));
    (next ?? group).focus();
  });

  const setRef = useMemo(
    () =>
      mergeRefs<HTMLDivElement>(
        // These run when the element is there, not while rendering: `mergeRefs` only keeps them.
        // eslint-disable-next-line react/refs
        (node) => {
          root.current = node;
        },
        list,
        // eslint-disable-next-line react/refs
        ref,
      ),
    [list, ref],
  );

  const toggle = (tag: string): void => {
    setSelected((current) => {
      if (current.includes(tag)) return current.filter((item) => item !== tag);
      return selectionMode === 'single' ? [tag] : [...current, tag];
    });
  };

  const remove = onRemove
    ? (tag: string, name: string): void => {
        const group = root.current;
        if (!group) return;
        const tags = tagsIn(group);
        const index = tags.findIndex((element) => element.dataset.value === tag);
        pending.current = { value: tag, name, next: (tags[index + 1] ?? tags[index - 1])?.dataset.value };
        onRemove(tag);
        if (selected.includes(tag)) setSelected(selected.filter((item) => item !== tag));
      }
    : undefined;

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented || (event.key !== 'Home' && event.key !== 'End')) return;
    const tags = root.current ? tagsIn(root.current) : [];
    const target = targetIn(tags.at(event.key === 'Home' ? 0 : -1));
    if (!target) return;
    event.preventDefault();
    target.focus();
  };

  const shared = {
    ref: setRef,
    'data-slot': 'tag-group',
    tabIndex: -1,
    // A leaving tag goes underneath, so its neighbours sweep over it instead of mixing with it.
    className: cn('sn-focus relative isolate *:data-ghost:-z-10 flex min-h-7 max-w-full flex-wrap items-center gap-1.5 rounded-md', className),
    ...props,
  };

  return (
    <TagGroupContext value={{ selectionMode, selected, toggle, remove, labels: text, disabled, interactive }}>
      {interactive ? (
        <Toolbar.Root disabled={disabled} onKeyDown={keys} {...shared}>
          {children}
        </Toolbar.Root>
      ) : (
        <div role="list" {...shared} tabIndex={undefined}>
          {children}
        </div>
      )}
    </TagGroupContext>
  );
}

export interface TagProps extends Omit<ComponentProps<'span'>, 'onToggle'> {
  /** What the group reports for this tag. */
  value: string;
  /** The tag’s name in words, when its children are not plain text. */
  textValue?: string;
  /**
   * Keeps this one in a group whose tags can be removed.
   * @default true
   */
  removable?: boolean;
  /**
   * Shows it but does not let it be picked or removed.
   * @default false
   */
  disabled?: boolean;
}

const target =
  'sn-focus relative inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-[inherit] disabled:cursor-not-allowed data-disabled:cursor-not-allowed';

/** One label. Arrow keys move between tags and Delete removes one. */
function Tag({ value, textValue, removable = true, disabled = false, className, children, onKeyDown, ...props }: TagProps) {
  const group = use(TagGroupContext);
  if (!group) throw new Error('Tag has to be inside a TagGroup.');
  const { selectionMode, selected, toggle, remove, labels, interactive } = group;
  const id = useId();
  const locale = useLocale();
  const off = disabled || group.disabled;
  const name = textValue ?? (typeof children === 'string' ? children : value);
  const selectable = selectionMode !== 'none';
  const canRemove = remove !== undefined && removable;
  const on = selectable && selected.includes(value);
  const removeLabel = fillLabel(locale, labels.remove, { name });
  // An ellipsis needs a block of text. With icons beside the words it is a row instead.
  const words = Children.toArray(children).every((child) => typeof child !== 'object');
  // A tag on its way out is a hair narrower than it was, which must not cost it a letter.
  const content = (
    <span className={cn('min-w-0 truncate in-data-ghost:text-clip', words ? 'block' : 'inline-flex items-center gap-1.5')}>
      {children}
    </span>
  );

  const keys = (event: KeyboardEvent<HTMLSpanElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented || off || !canRemove) return;
    if (event.key !== 'Delete' && event.key !== 'Backspace') return;
    event.preventDefault();
    remove(value, name);
  };

  const removeProps = {
    'aria-label': removeLabel,
    onClick: () => remove?.(value, name),
    className:
      'sn-focus sn-target relative me-1 inline-flex size-5 shrink-0 cursor-pointer items-center justify-center self-center rounded-sm transition-[background-color,scale] duration-120 hover:bg-[color-mix(in_oklab,currentColor_14%,transparent)] active:scale-90 disabled:cursor-not-allowed data-disabled:cursor-not-allowed motion-reduce:active:scale-100',
    children: <XIcon aria-hidden="true" className="size-3.5" />,
  };

  return (
    <span
      data-slot="tag"
      data-value={value}
      data-selected={on || undefined}
      data-disabled={off || undefined}
      role={interactive ? undefined : 'listitem'}
      onKeyDown={keys}
      className={cn(
        'inline-flex h-7 max-w-full min-w-0 items-stretch rounded-md border border-transparent bg-block text-sm text-secondary-foreground pointer-coarse:h-9',
        '[transition:border-radius_var(--spring-loose),scale_var(--spring-pop),background-color_120ms,color_120ms]',
        'motion-reduce:[transition:background-color_120ms,color_120ms]',
        selectable && 'has-[[data-tag-target]:hover]:bg-block-hover has-[[data-tag-target]:active]:scale-95 motion-reduce:has-[[data-tag-target]:active]:scale-100',
        'data-selected:sn-loose data-selected:bg-primary data-selected:text-primary-foreground data-selected:has-[[data-tag-target]:hover]:bg-primary-hover',
        'data-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {selectable ? (
        <>
          <Toolbar.Button
            data-tag-target=""
            disabled={off}
            aria-describedby={canRemove ? id : undefined}
            render={<Toggle pressed={on} onPressedChange={() => toggle(value)} />}
            className={cn(target, canRemove ? 'ps-2.5 pe-1' : 'px-2.5')}
          >
            {content}
          </Toolbar.Button>
          {canRemove ? (
            <>
              {/* Out of the tab order: Delete does this from the keyboard. */}
              <button type="button" tabIndex={-1} disabled={off} {...removeProps} />
              <span id={id} hidden>
                {fillLabel(locale, labels.removeHint, { name })}
              </span>
            </>
          ) : null}
        </>
      ) : (
        <>
          <span className={cn('inline-flex min-w-0 items-center', canRemove ? 'ps-2.5 pe-1' : 'px-2.5')}>{content}</span>
          {canRemove ? <Toolbar.Button data-tag-target="" disabled={off} {...removeProps} /> : null}
        </>
      )}
    </span>
  );
}

export { Tag, TagGroup };
