'use client';

import { SearchIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useHotkey } from '../../hooks/use-hotkey.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  type InputGroupInputProps,
  type InputGroupSize,
} from '../input-group/input-group.tsx';
import { Kbd, toAriaKeys, useAppleKeys } from '../kbd/kbd.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = { clear: 'Clear search', searching: 'Searching' };

export interface SearchFieldProps extends Omit<InputGroupInputProps, 'value' | 'defaultValue' | 'type'> {
  /** The text, when you own it. */
  value?: string;
  /**
   * The text to start with.
   * @default ''
   */
  defaultValue?: string;
  /** Called with the text when someone presses Enter. */
  onSearch?: (value: string) => void;
  /** Called after the clear button or Escape empties the field. */
  onClear?: () => void;
  /**
   * Turns the magnifier into a spinner. A search that finishes within 150 ms
   * never shows it.
   * @default false
   */
  loading?: boolean;
  /**
   * Keys that move focus here from anywhere, such as `mod+k` or `/`. They are
   * shown at the end of the empty field.
   */
  shortcut?: string;
  /**
   * Height of the field.
   * @default 'default'
   */
  size?: InputGroupSize;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
  /** For the box around the input. */
  className?: string;
}

/** A quick answer never flashes a spinner, and one that did appear does not blink away. */
function useLateSpinner(loading: boolean): boolean {
  const [spinning, setSpinning] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (loading === spinning) return;
    const wait = loading ? 150 : Math.max(0, 300 - (performance.now() - since.current));
    const timer = setTimeout(() => {
      since.current = performance.now();
      setSpinning(loading);
    }, wait);
    return () => clearTimeout(timer);
  }, [loading, spinning]);
  return spinning;
}

/** A search box with a clear button. Escape empties it and Enter searches. */
function SearchField({
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onSearch,
  onClear,
  loading = false,
  shortcut,
  size = 'default',
  labels: own,
  className,
  onKeyDown,
  disabled,
  readOnly,
  ref,
  ...props
}: SearchFieldProps) {
  const labels = useLabels('search-field', defaultLabels, own);
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue });
  const input = useRef<HTMLInputElement | null>(null);
  const apple = useAppleKeys();
  const clearable = value !== '' && !disabled && !readOnly;

  const spinning = useLateSpinner(loading);

  useEffect(() => {
    prepareAnnouncer();
  }, []);
  useEffect(() => {
    if (spinning) announce(labels.searching);
  }, [spinning, labels]);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const reset = (): void => setValue(defaultValue);
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [defaultValue, setValue]);

  useHotkey(
    shortcut ?? '',
    () => {
      input.current?.focus();
      input.current?.select();
    },
    { enabled: Boolean(shortcut) && !disabled },
  );

  const change: NonNullable<SearchFieldProps['onValueChange']> = (next, details) => {
    onValueChange?.(next, details);
    if (!details.isCanceled) setValue(next);
  };

  const clear = (): void => {
    // Set through the element, so the form and any listeners hear it like typing.
    const element = input.current;
    if (element) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(element, '');
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.focus();
    }
    onClear?.();
  };

  return (
    <InputGroup size={size} data-slot="search-field" className={cn('flex-nowrap overflow-hidden', className)}>
      <InputGroupAddon>
        <span data-slot="search-field-icon" className="grid size-4 place-items-center">
          <Swap value={spinning} effect="pop">
            {spinning ? <Spinner label="" /> : <SearchIcon aria-hidden="true" className="size-4" />}
          </Swap>
        </span>
      </InputGroupAddon>
      <InputGroupInput
        ref={mergeRefs(input, ref)}
        type="search"
        enterKeyHint="search"
        value={value}
        onValueChange={change}
        disabled={disabled}
        readOnly={readOnly}
        aria-busy={loading || undefined}
        aria-keyshortcuts={shortcut ? toAriaKeys(shortcut, apple) : undefined}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || isComposing(event)) return;
          if (event.key === 'Enter') onSearch?.(event.currentTarget.value);
          // With text in the field, Escape empties it. A dialog around it closes on the next press.
          if (event.key === 'Escape' && clearable) {
            event.preventDefault();
            event.stopPropagation();
            clear();
          }
        }}
        className="peer/search [&::-webkit-search-cancel-button]:appearance-none"
        {...props}
      />
      <span data-slot="search-field-end" className="order-1 grid min-w-9 shrink-0 self-stretch pointer-coarse:min-w-11 peer-focus/search:*:data-[slot=search-field-shortcut]:opacity-0">
        {shortcut ? (
          <span
            aria-hidden="true"
            data-slot="search-field-shortcut"
            className={cn(
              'col-start-1 row-start-1 flex items-center justify-end pe-1.5 transition-opacity duration-120 pointer-coarse:hidden',
              value !== '' && 'opacity-0',
            )}
          >
            <Kbd keys={shortcut} />
          </span>
        ) : null}
        <SearchFieldClear shown={clearable} aria-label={labels.clear} onClick={clear} />
      </span>
    </InputGroup>
  );
}

/** The end of the field, sliced off: it slides in when there is something to clear. */
function SearchFieldClear({ shown, ...props }: ComponentProps<'button'> & { shown: boolean }) {
  return (
    <button
      type="button"
      data-slot="search-field-clear"
      data-shown={shown ? '' : undefined}
      // Hidden, it is out of the Tab order and cannot be pressed.
      className={cn(
        'col-start-1 row-start-1 grid w-9 cursor-pointer place-items-center justify-self-end rounded-s-[3px] rounded-e-[calc(var(--radius)-1px)] border border-transparent bg-secondary text-secondary-foreground sn-focus-inset pointer-coarse:w-11',
        'hover:bg-secondary-hover active:*:scale-85',
        'invisible translate-x-2 opacity-0 [clip-path:inset(0_0_0_100%)] rtl:-translate-x-2 rtl:[clip-path:inset(0_100%_0_0)]',
        '[transition:translate_110ms_var(--ease-snap),clip-path_110ms_var(--ease-snap),opacity_110ms,visibility_0s_110ms,background-color_120ms]',
        'data-shown:visible data-shown:translate-x-0 data-shown:opacity-100 data-shown:[clip-path:inset(0_0_0_0)] rtl:data-shown:translate-x-0 rtl:data-shown:[clip-path:inset(0_0_0_0)]',
        'data-shown:[transition:translate_var(--spring-press),clip-path_var(--spring-press),opacity_80ms,visibility_0s,background-color_120ms]',
        'motion-reduce:translate-x-0 motion-reduce:[clip-path:none] motion-reduce:data-shown:[clip-path:none] motion-reduce:rtl:translate-x-0 motion-reduce:rtl:[clip-path:none]',
      )}
      {...props}
    >
      <XIcon aria-hidden="true" className="size-4 transition-[scale] duration-100" />
    </button>
  );
}

export { SearchField };
