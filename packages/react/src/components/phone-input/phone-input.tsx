'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
} from 'react';
import { flushSync } from 'react-dom';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { collator } from '../../lib/intl.ts';
import { travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
} from '../combobox/combobox.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import { COUNTRIES, formatNational, readPhone, toE164, type Country, type Reading } from './countries.ts';

export { formatPhoneNumber } from './countries.ts';

export type PhoneInputSize = 'sm' | 'default' | 'lg';

const defaultLabels = {
  country: 'Country code',
  search: 'Search countries',
  empty: 'No country matches.',
};

export type PhoneInputLabels = typeof defaultLabels;

const heights: Record<PhoneInputSize, string> = {
  sm: 'h-8',
  default: 'h-9 pointer-coarse:h-11',
  lg: 'h-11',
};

/** How long the country part stays loose after a number told us where it is from. */
const LOOSE_FOR = 700;

export interface PhoneInputProps
  extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'size' | 'type' | 'children'> {
  /** The number in E.164 form, such as `+46701234567`. An empty string is no number. */
  value?: string;
  /**
   * The starting number when you do not control it.
   * @default ''
   */
  defaultValue?: string;
  /** Called with the number in E.164 form while it is typed. */
  onValueChange?: (value: string) => void;
  /** The chosen country as a two letter code, such as `SE`. */
  country?: string;
  /**
   * The country a number without a `+` belongs to, at the start.
   * @default 'US'
   */
  defaultCountry?: string;
  /** Called when the country changes, by choice or because of the number. */
  onCountryChange?: (country: string) => void;
  /** The only countries to offer. All of them when left out. */
  countries?: readonly string[];
  /** Countries to list first, such as the ones most customers live in. */
  preferredCountries?: readonly string[];
  /**
   * Height of the field. Match it to the buttons on the same row.
   * @default 'default'
   */
  size?: PhoneInputSize;
  /** Marks it wrong. Inside a `Field` this happens by itself. */
  invalid?: boolean;
  /** Replaces the built-in texts. */
  labels?: Partial<PhoneInputLabels>;
  className?: string;
}

/** Characters that are part of the number. The rest is spacing we add ourselves. */
const meaningful = (text: string): string => text.replace(/[^+\d\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, '');

/** Where in `text` its first `count` meaningful characters end. */
function caretAfter(text: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (meaningful(text[index]!) && (seen += 1) === count) return index + 1;
  }
  return text.length;
}

/**
 * A phone number with its country. It spaces the digits while you type, reads
 * pasted numbers and gives you the E.164 form. It does not check that the
 * number exists.
 */
function PhoneInput({
  value,
  defaultValue = '',
  onValueChange,
  country,
  defaultCountry = 'US',
  onCountryChange,
  countries,
  preferredCountries,
  size = 'default',
  invalid,
  labels,
  disabled,
  readOnly,
  required,
  name,
  form,
  className,
  ref,
  onPaste,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: PhoneInputProps) {
  const text = useLabels('phone-input', defaultLabels, labels);
  const locale = useLocale();
  const names = useMemo(() => new Intl.DisplayNames(locale, { type: 'region' }), [locale]);
  const known = (iso: string | undefined): Country => COUNTRIES.get(iso ?? '') ?? COUNTRIES.get('US')!;
  const fromValue = (next: string, current: Country): Reading =>
    next ? readPhone(next, current) : { country: current, digits: '', text: '', value: '' };

  const [own, setOwn] = useState<Reading>(() => fromValue(value ?? defaultValue, known(country ?? defaultCountry)));
  const chosen = country === undefined ? own.country : known(country);
  // What was typed is kept while the parent echoes it, so the spacing stays put.
  let shown = own;
  if (value !== undefined && value !== own.value) shown = fromValue(value, chosen);
  else if (chosen.iso !== own.country.iso) {
    shown = { country: chosen, digits: own.digits, text: formatNational(own.digits, chosen), value: toE164(own.digits, chosen) };
  }
  const latest = useRef(shown);
  useLayoutEffect(() => {
    latest.current = shown;
  });

  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const picked = useRef(false);
  const composing = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [found, setFound] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => prepareAnnouncer(), []);

  useEffect(() => {
    if (!found) return;
    const timer = setTimeout(() => setFound(0), LOOSE_FOR);
    return () => clearTimeout(timer);
  }, [found]);

  // The country part grows and shrinks to its new code instead of jumping.
  const width = useRef(0);
  useLayoutEffect(() => {
    const button = trigger.current;
    if (!button) return;
    const next = button.offsetWidth;
    if (width.current && width.current !== next) {
      travel(button, 'width', [width.current - next], { spring: 'move', rest: next });
    }
    width.current = next;
  }, [shown.country.iso]);

  const commit = (next: Reading): void => {
    const before = latest.current;
    latest.current = next;
    setOwn(next);
    if (next.country.iso !== before.country.iso) onCountryChange?.(next.country.iso);
    if (next.value !== before.value) onValueChange?.(next.value);
  };

  /** Takes new text from the person, and says so when it moved the country. */
  const take = (raw: string): Reading => {
    const before = latest.current;
    const next = readPhone(raw, before.country);
    if (next.country.iso !== before.country.iso) {
      setFound((count) => count + 1);
      announce(`${names.of(next.country.iso)} +${next.country.dial}`);
    }
    return next;
  };

  const type = (element: HTMLInputElement, inputType: string): void => {
    const raw = element.value;
    const caret = element.selectionStart ?? raw.length;
    let typed = raw;
    let count = meaningful(raw.slice(0, caret)).length;
    // Deleting a space or a bracket alone would bring it straight back, so the digit beside it goes.
    if (inputType.startsWith('delete') && meaningful(raw) === meaningful(latest.current.text) && raw !== latest.current.text) {
      const back = inputType !== 'deleteContentForward';
      const digits = meaningful(raw);
      const gone = back ? count - 1 : count;
      if (gone >= 0) typed = digits.slice(0, gone) + digits.slice(gone + 1);
      if (back) count = Math.max(0, count - 1);
    }
    const next = take(typed);
    // A dialling code that was recognised leaves the field, so the caret moves with it.
    const dropped = meaningful(typed).length - meaningful(next.text).length;
    const at = meaningful(typed).startsWith('+') || dropped > 0 ? Math.max(0, count - dropped) : count;
    flushSync(() => {
      setDraft(null);
      commit(next);
    });
    const position = caretAfter(next.text, at);
    element.setSelectionRange(position, position);
  };

  const change = (event: ChangeEvent<HTMLInputElement>): void => {
    props.onChange?.(event);
    // Half composed characters are left alone until they are confirmed.
    if (composing.current) setDraft(event.target.value);
    else type(event.target, (event.nativeEvent as InputEvent).inputType ?? '');
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>): void => {
    onPaste?.(event);
    const pasted = event.clipboardData.getData('text').trim();
    // A whole international number replaces what was there, wherever the caret is.
    if (event.defaultPrevented || readOnly || !/^(?:tel:)?\s*(?:\(?\+|00[1-9])/i.test(pasted)) return;
    event.preventDefault();
    const element = event.currentTarget;
    const next = take(pasted);
    flushSync(() => commit(next));
    element.setSelectionRange(next.text.length, next.text.length);
  };

  const choose = (iso: string): void => {
    const next = known(iso);
    const current = latest.current;
    picked.current = true;
    commit({ country: next, digits: current.digits, text: formatNational(current.digits, next), value: toE164(current.digits, next) });
  };

  // A form reset goes back to the start.
  const reset = useRef(() => {});
  useEffect(() => {
    reset.current = () => commit(fromValue(defaultValue, known(defaultCountry)));
  });
  useEffect(() => {
    const owner = input.current?.form;
    if (!owner) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) reset.current();
    };
    owner.addEventListener('reset', restore);
    return () => owner.removeEventListener('reset', restore);
  }, []);

  const [query, setQuery] = useState('');

  const { offered, divider } = useMemo(() => {
    const all = (countries ?? [...COUNTRIES.keys()]).filter((iso) => COUNTRIES.has(iso));
    const first = (preferredCountries ?? []).filter((iso) => all.includes(iso));
    const sort = collator(locale);
    const rest = all.filter((iso) => !first.includes(iso)).sort((a, b) => sort.compare(names.of(a)!, names.of(b)!));
    // The first country after the usual ones gets a cut above it.
    return { offered: [...first, ...rest], divider: first.length ? rest[0] : undefined };
  }, [countries, preferredCountries, locale, names]);

  const matches = (iso: string, query: string): boolean => {
    const wanted = query.trim().replace(/^\+|^00/, '');
    if (!wanted) return true;
    if (/^\d+$/.test(wanted)) return COUNTRIES.get(iso)!.dial.startsWith(wanted);
    const fold = (words: string): string => words.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(locale);
    return fold(names.of(iso)!).includes(fold(wanted)) || iso.toLowerCase() === wanted.toLowerCase();
  };

  const setRef = useMemo(() => mergeRefs(input, ref), [ref]);
  const dial = `+${shown.country.dial}`;

  return (
    // Phone numbers read left to right in every language.
    <div
      dir="ltr"
      data-slot="phone-input"
      data-disabled={disabled || undefined}
      className={cn('w-full min-w-0 sn-cut-x', className)}
    >
      {/* A field of its own, or a `Field` around this would give the button its name. */}
      <FieldPrimitive.Root className={cn('flex shrink-0 rounded-lg', size === 'sm' && 'rounded-md')}>
        <Combobox
          items={offered}
          value={shown.country.iso}
          onValueChange={(iso) => {
            if (typeof iso === 'string') choose(iso);
          }}
          open={open && !readOnly}
          onOpenChange={(next) => {
            if (next) picked.current = false;
            setOpen(next);
          }}
          itemToStringLabel={(iso: string) => names.of(iso) ?? iso}
          filter={matches}
          onInputValueChange={setQuery}
          disabled={disabled}
          readOnly={readOnly}
        >
          <ComboboxTrigger
            ref={trigger}
            data-found={found ? '' : undefined}
            aria-label={`${text.country}: ${names.of(shown.country.iso)} ${dial}`}
            className={cn(
              'w-auto gap-1.5 rounded-[inherit] ps-3 pe-2 tabular-nums *:data-[slot=combobox-trigger-value]:overflow-visible',
              '[transition:border-radius_var(--spring-loose),background-color_120ms] motion-reduce:transition-none data-found:sn-loose data-popup-open:bg-accent',
              'aria-invalid:border-destructive-edge',
              heights[size],
              size === 'sm' && 'ps-2.5 pe-1.5',
            )}
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Swap value={shown.country.iso}>
                <span className="font-medium">{shown.country.iso}</span>
              </Swap>
              <Swap value={dial}>
                <span className="text-muted-foreground">{dial}</span>
              </Swap>
            </span>
          </ComboboxTrigger>
          <ComboboxContent
            className="w-72"
            // Having chosen, the next thing is the number. Escape goes back to the button.
            finalFocus={() => (picked.current ? input.current : true)}
          >
            <ComboboxInput aria-label={text.search} placeholder={text.search} autoComplete="off" />
            <ComboboxEmpty>{text.empty}</ComboboxEmpty>
            <ComboboxList>
              {(iso: string) => (
                <Fragment key={iso}>
                {iso === divider && !query ? <ComboboxSeparator /> : null}
                <ComboboxItem value={iso}>
                  <span aria-hidden="true" className="w-6 shrink-0 text-xs font-medium text-muted-foreground">
                    {iso}
                  </span>
                  <span className="min-w-0 flex-1" dir="auto">
                    {names.of(iso)}
                  </span>
                  <span dir="ltr" className="shrink-0 text-muted-foreground tabular-nums">+{COUNTRIES.get(iso)!.dial}</span>
                </ComboboxItem>
                </Fragment>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </FieldPrimitive.Root>
      <FieldPrimitive.Control
        ref={setRef}
        {...({
          type: 'tel',
          inputMode: 'tel',
          autoComplete: 'tel',
          ...props,
          required,
          readOnly,
          'aria-invalid': invalid || props['aria-invalid'] || undefined,
        } as FieldPrimitive.Control.Props)}
        disabled={disabled}
        value={shown.value}
        render={(given) => {
          const { value: _, name: fieldName, onChange: __, ...control } = given as ComponentProps<'input'>;
          return (
          // One part of the block, whatever it holds, so the outer corners stay round.
          <div className={cn('flex min-w-0 flex-1 rounded-lg', size === 'sm' && 'rounded-md')}>
            <input
              {...control}
              data-slot="phone-input-field"
              form={form}
              value={draft ?? shown.text}
              onChange={change}
              onPaste={paste}
              onCompositionStart={(event) => {
                composing.current = true;
                onCompositionStart?.(event);
              }}
              onCompositionEnd={(event) => {
                composing.current = false;
                onCompositionEnd?.(event);
                type(event.currentTarget, 'insertText');
              }}
              className={cn(
                'w-full min-w-0 flex-1 rounded-[inherit] sn-well px-3 text-sm tabular-nums placeholder:text-muted-foreground pointer-coarse:text-base',
                size === 'sm' && 'px-2.5',
                size === 'lg' && 'px-3.5 text-base',
                heights[size],
              )}
            />
            {(name ?? fieldName) ? (
              <input type="hidden" name={name ?? fieldName} form={form} value={shown.value} disabled={disabled} />
            ) : null}
          </div>
          );
        }}
      />
    </div>
  );
}

export { PhoneInput };
