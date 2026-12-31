'use client';

import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete';
import { Field as FieldPrimitive } from '@base-ui/react/field';
import { XIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type KeyboardEvent,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Autocomplete, AutocompleteContent, AutocompleteItem, AutocompleteList } from '../autocomplete/autocomplete.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({
  remove: 'Remove {name}',
  edit: 'Edit {name}',
  added: { one: '{name} added', other: '{count} added' },
  removed: '{name} removed',
  duplicate: '{name} is already added',
  full: { other: 'You can add up to {max}' },
  count: { other: '{count} of {max}' },
  hint: 'Enter edits a tag, Delete removes it',
  list: 'Tags',
});

export type TagsInputLabels = typeof defaultLabels;

export interface TagsInputProps
  extends Omit<ComponentProps<'input'>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'className' | 'max'> {
  /** The tags, when you own them. */
  value?: string[];
  /**
   * The tags at the start.
   * @default []
   */
  defaultValue?: string[];
  /** Called with every tag after one is added, edited or removed. */
  onValueChange?: (value: string[]) => void;
  /** The most tags there can be. */
  max?: number;
  /**
   * Typing one of these adds the tag. Pasted text is split on them, and on line
   * breaks and tabs.
   * @default [',']
   */
  delimiters?: string[];
  /** Return a sentence that says how to fix a tag that will not do, or nothing when it is fine. */
  validate?: (tag: string) => string | null | undefined;
  /**
   * Turns what is left in the field into a tag when focus moves away.
   * @default true
   */
  addOnBlur?: boolean;
  /** Offered in a list while typing. Anything else can still be added. */
  suggestions?: string[];
  /** Your translations of the built-in texts. */
  labels?: Partial<TagsInputLabels>;
  /** Goes on the box around the tags and the field. */
  className?: string;
}

const same = (a: string, b: string): boolean => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Words and short phrases, typed one after another. Each becomes a tag that can be edited or removed. */
function TagsInput({
  value,
  defaultValue = [],
  onValueChange,
  max,
  delimiters = [','],
  validate,
  addOnBlur = true,
  suggestions,
  labels,
  className,
  name,
  disabled,
  readOnly,
  required,
  placeholder,
  onKeyDown,
  onPaste,
  onBlur,
  ref,
  ...props
}: TagsInputProps) {
  const text = useLabels('tags-input', defaultLabels, labels);
  const locale = useLocale();
  const [tags, setTags] = useControllableState<string[]>({ value, defaultValue, onChange: onValueChange });
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const well = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const places = useRef(new Map<HTMLElement, { x: number; y: number }>());
  // What the next commit has to do once the new tags are on screen.
  const next = useRef<{ formed?: string[]; focus?: number | 'input'; edited?: boolean }>({});
  const initial = useRef(defaultValue);
  const problemId = useId();
  const hintId = useId();
  const locked = disabled === true || readOnly === true;
  const full = max !== undefined && tags.length >= max;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const reset = (): void => {
      setTags(initial.current);
      setDraft('');
      setProblem(null);
    };
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [setTags]);

  const chips = (): HTMLElement[] => [...(well.current?.querySelectorAll<HTMLElement>('[data-slot=tags-input-tag]:not([data-ghost])') ?? [])];
  const focusTag = (index: number): void => chips()[index]?.querySelector<HTMLElement>('[data-tag-label]')?.focus();

  // Tags close up over the gap a removed one leaves, and a new one is cut out around its word.
  useLayoutEffect(() => {
    const box = well.current;
    if (!box) return;
    const { formed, focus, edited } = next.current;
    next.current = {};
    const items = [...box.querySelectorAll<HTMLElement>('[data-tag-item]:not([data-ghost])')];
    const before = places.current;
    const now = new Map(items.map((item) => [item, { x: item.offsetLeft, y: item.offsetTop }]));
    let removed = false;
    for (const [item, place] of before) {
      if (now.has(item) || item.dataset.slot !== 'tags-input-tag') continue;
      removed = true;
      const ghost = item.cloneNode(true) as HTMLElement;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.setAttribute('data-ghost', '');
      ghost.inert = true;
      Object.assign(ghost.style, { position: 'absolute', left: `${place.x}px`, top: `${place.y}px`, margin: '0', zIndex: '-1' });
      box.append(ghost);
      const fade = motion(ghost, { opacity: [1, 0], scale: ['1', '0.92'] }, { duration: 100, fill: 'forwards' });
      if (fade) fade.finished.finally(() => ghost.remove()).catch(() => undefined);
      else ghost.remove();
    }
    if (removed || edited) {
      for (const [item, place] of now) {
        const old = before.get(item);
        if (old) glideFrom(item, { x: old.x - place.x, y: old.y - place.y }, { spring: 'move' });
      }
    }
    places.current = now;
    if (formed) {
      const rtl = getComputedStyle(box).direction === 'rtl';
      chips()
        .filter((chip) => formed.includes(chip.dataset.value ?? ''))
        .slice(0, 6)
        .forEach((chip, index) => {
          // It starts as the bare word: the fill and the cross are cut out around it.
          const trail = Math.max(0, chip.offsetWidth - (chip.querySelector<HTMLElement>('[data-tag-label]')?.offsetWidth ?? 0));
          const from = rtl ? `inset(6px 6px 6px ${trail}px round 2px)` : `inset(6px ${trail}px 6px 6px round 2px)`;
          motion(chip, { clipPath: [from, 'inset(0px 0px 0px 0px round 6px)'] }, { spring: 'pop', delay: index * 25, fill: 'backwards' });
        });
    }
    if (focus === 'input') input.current?.focus();
    else if (focus !== undefined) focusTag(focus);
  });

  const pulse = (tag: string): void => {
    const chip = chips().find((item) => same(item.dataset.value ?? '', tag));
    if (!chip) return;
    motion(chip, { scale: ['1', '1.08', '1'] }, { duration: 240 });
    motion(chip, { backgroundColor: ['var(--accent)', getComputedStyle(chip).backgroundColor] }, { duration: 600 });
  };

  const nudge = (): void => {
    motion(input.current!, { translate: ['0 0', '-4px 0', '4px 0', '-2px 0', '0 0'] }, { duration: 280 });
  };

  /** Why a word cannot become a tag among `others`, having said so. */
  const refuse = (tag: string, others: readonly string[]): boolean => {
    const twin = others.find((item) => same(item, tag));
    if (twin !== undefined) {
      pulse(twin);
      announce(fillLabel(locale, text.duplicate, { name: twin }));
      return true;
    }
    const wrong = validate?.(tag);
    if (wrong) {
      setProblem(wrong);
      announce(wrong, 'assertive');
      nudge();
      return true;
    }
    return false;
  };

  /** Adds as many as will go and gives back the ones that did not. */
  const add = (words: string[]): string[] => {
    const added: string[] = [];
    const left: string[] = [];
    let ran = false;
    for (const word of words.map((item) => item.trim()).filter(Boolean)) {
      if (max !== undefined && tags.length + added.length >= max) {
        left.push(word);
        ran = true;
        continue;
      }
      const all = [...tags, ...added];
      if (all.some((item) => same(item, word))) refuse(word, all);
      else if (refuse(word, all)) left.push(word);
      else added.push(word);
    }
    if (added.length) {
      next.current.formed = added;
      setTags([...tags, ...added]);
      setProblem(null);
      announce(fillLabel(locale, text.added, { count: added.length, name: added[0]! }));
    }
    if (ran) {
      announce(fillLabel(locale, text.full, { max: max! }));
      nudge();
    }
    return left;
  };

  const commit = (): void => setDraft(add([draft]).join(', '));

  const remove = (index: number, focus?: number | 'input'): void => {
    const gone = tags[index];
    if (gone === undefined) return;
    next.current.focus = focus;
    setTags(tags.filter((_, item) => item !== index));
    announce(fillLabel(locale, text.removed, { name: gone }));
  };

  const finishEdit = (index: number, raw: string | null, refocus: boolean): void => {
    // The field grew or shrank as it was typed in, so this is where the neighbours are now.
    // The tag being edited is left out: it is replaced, not removed.
    const edited = chips()[index];
    for (const item of well.current?.querySelectorAll<HTMLElement>('[data-tag-item]:not([data-ghost])') ?? []) {
      places.current.set(item, { x: item.offsetLeft, y: item.offsetTop });
    }
    if (edited) places.current.delete(edited);
    next.current.edited = true;
    setEditing(null);
    if (refocus) next.current.focus = index;
    const word = raw?.trim();
    const old = tags[index];
    if (word === undefined || old === undefined || word === old) return;
    if (word === '') return remove(index, refocus ? 'input' : undefined);
    if (refuse(word, tags.filter((_, item) => item !== index))) return;
    setTags(tags.map((tag, item) => (item === index ? word : tag)));
    setProblem(null);
  };

  const changeDraft = (typed: string): void => {
    setProblem(null);
    const split = delimiters.some((mark) => typed.includes(mark));
    if (!split) return setDraft(typed);
    const parts = typed.split(new RegExp(delimiters.map(escape).join('|')));
    const rest = parts.pop() ?? '';
    setDraft([...add(parts), rest].filter(Boolean).join(', '));
  };

  const inputKeys = (event: KeyboardEvent<HTMLInputElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented || locked || isComposing(event)) return;
    const field = event.currentTarget;
    // An email field has no caret position to read, so there only an empty field counts.
    const atStart = field.value === '' || (field.selectionStart === 0 && field.selectionEnd === 0);
    // It also hides a space at the end, so a space that splits has to be caught here.
    if (field.type === 'email' && event.key === ' ' && delimiters.includes(' ')) {
      event.preventDefault();
      if (draft.trim()) commit();
      return;
    }
    const back = getComputedStyle(field).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === 'Enter') {
      // A highlighted suggestion is picked by the list itself.
      if (field.getAttribute('aria-activedescendant') || !draft.trim()) return;
      event.preventDefault();
      commit();
    } else if ((event.key === 'Backspace' || event.key === back) && atStart && tags.length) {
      event.preventDefault();
      focusTag(tags.length - 1);
    }
  };

  const tagKeys = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const { key } = event;
    const last = tags.length - 1;
    if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) focusTag(Math.max(0, index - 1));
    else if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (index === last) input.current?.focus();
      else focusTag(index + 1);
    } else if (key === 'Home') focusTag(0);
    else if (key === 'End' || key === 'Escape') input.current?.focus();
    else if (!locked && key === 'Backspace') remove(index, index === last ? 'input' : Math.max(0, index - 1));
    else if (!locked && key === 'Delete') remove(index, index === last ? 'input' : index);
    else if (!locked && key === 'F2') setEditing(index);
    else return;
    event.preventDefault();
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>): void => {
    onPaste?.(event);
    if (event.defaultPrevented || locked) return;
    const pasted = event.clipboardData.getData('text');
    const splitter = new RegExp([...delimiters.map(escape), '\\r?\\n', '\\t'].join('|'));
    if (!splitter.test(pasted)) return;
    event.preventDefault();
    const { selectionStart, selectionEnd } = event.currentTarget;
    const whole = draft.slice(0, selectionStart ?? draft.length) + pasted + draft.slice(selectionEnd ?? draft.length);
    setDraft(add(whole.split(splitter)).join(', '));
  };

  const inputProps = {
    'data-slot': 'tags-input-field',
    placeholder: full ? fillLabel(locale, text.full, { max }) : tags.length ? undefined : placeholder,
    disabled,
    readOnly: readOnly || full,
    enterKeyHint: 'enter' as const,
    onKeyDown: inputKeys,
    onPaste: paste,
    onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
      onBlur?.(event);
      if (addOnBlur && !locked && draft.trim() && !well.current?.contains(event.relatedTarget)) commit();
    },
    className:
      'h-7 w-0 min-w-16 flex-1 border-0 bg-transparent ps-1.5 pe-1 text-inherit text-ellipsis outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed pointer-coarse:h-9', // lint-ok: outline - the well around it draws the ring
  };

  const setInput = mergeRefs(input, ref);

  // The same word can be in a given `value` twice, so each gets a key of its own.
  const counts = new Map<string, number>();
  const keyed = tags.map((tag) => {
    const count = counts.get(tag) ?? 0;
    counts.set(tag, count + 1);
    return { tag, key: `${count} ${tag}` };
  });

  /** The field, and one hidden input per tag under the name of the component or its `Field`. */
  const renderField = ({ name: fieldName = name, ...own }: ComponentProps<'input'>) => (
    <>
      <input
        {...own}
        aria-describedby={cn(own['aria-describedby'], problem && problemId) || undefined}
        aria-invalid={problem ? true : own['aria-invalid']}
      />
      {fieldName && !disabled ? keyed.map(({ tag, key }) => <input key={key} type="hidden" name={fieldName} form={own.form} value={tag} />) : null}
    </>
  );

  const field = suggestions ? (
    <AutocompletePrimitive.Input
      ref={setInput}
      {...(props as AutocompletePrimitive.Input.Props)}
      {...inputProps}
      required={required && !tags.length}
      render={renderField}
    />
  ) : (
    <FieldPrimitive.Control
      ref={setInput}
      {...(props as FieldPrimitive.Control.Props)}
      {...inputProps}
      value={draft}
      required={required && !tags.length}
      onValueChange={changeDraft}
      render={renderField}
    />
  );

  const box = (
    <div
      ref={well}
      data-slot="tags-input"
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      data-full={full || undefined}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        input.current?.focus();
      }}
      className={cn(
        'sn-well relative isolate flex min-h-9 w-full min-w-0 cursor-text flex-wrap items-center gap-1 p-0.75 text-sm pointer-coarse:min-h-11 pointer-coarse:text-base',
        className,
      )}
    >
      {tags.length ? (
        <span role="list" aria-label={text.list} className="contents">
          {keyed.map(({ tag, key }, index) => (
            <span
              key={key}
              role="listitem"
              data-slot="tags-input-tag"
              data-tag-item=""
              data-value={tag}
              className={cn(
                'inline-flex h-7 max-w-full min-w-0 items-center rounded-[calc(var(--radius)-4px)] border border-transparent bg-block text-secondary-foreground pointer-coarse:h-9',
                'transition-[border-radius,background-color] duration-120 has-[[data-tag-label]:focus-visible]:sn-loose has-[[data-tag-label]:focus-visible]:bg-primary has-[[data-tag-label]:focus-visible]:text-primary-foreground',
              )}
            >
              {editing === index ? (
                <TagEditor tag={tag} label={fillLabel(locale, text.edit, { name: tag })} onDone={(word, refocus) => finishEdit(index, word, refocus)} />
              ) : (
                <>
                  <button
                    type="button"
                    data-tag-label=""
                    tabIndex={-1}
                    disabled={disabled}
                    aria-describedby={locked ? undefined : hintId}
                    onKeyDown={(event) => tagKeys(event, index)}
                    onClick={(event) => {
                      // Enter and Space on a tag edit it. A pointer selects first and edits on the second press.
                      if (!locked && (event.detail === 0 || event.detail === 2)) setEditing(index);
                      else event.currentTarget.focus({ focusVisible: true } as FocusOptions);
                    }}
                    className={cn('sn-focus-inset min-w-0 cursor-default self-stretch rounded-[inherit] ps-2', locked ? 'pe-2' : 'pe-1')}
                  >
                    {/* The word picks its own direction, so a long one loses its end and not its start. */}
                    <span dir="auto" className="block truncate">
                      {tag}
                    </span>
                  </button>
                  {locked ? null : (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={fillLabel(locale, text.remove, { name: tag })}
                      onClick={() => remove(index, 'input')}
                      className="sn-target relative me-0.5 grid size-5 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground transition-[background-color,color,scale] duration-120 hover:bg-[color-mix(in_oklab,currentColor_14%,transparent)] hover:text-foreground active:scale-90 motion-reduce:active:scale-100"
                    >
                      <XIcon aria-hidden="true" className="size-3.5" />
                    </button>
                  )}
                </>
              )}
            </span>
          ))}
        </span>
      ) : null}
      <span data-tag-item="" className="flex flex-1 items-center gap-2">
        {field}
        {max === undefined ? null : (
          <span data-slot="tags-input-count" dir="auto" className="me-1.5 shrink-0 text-xs text-muted-foreground tabular-nums">
            {fillLabel(locale, text.count, { count: tags.length, max })}
          </span>
        )}
      </span>
      <span id={hintId} hidden>
        {text.hint}
      </span>
    </div>
  );

  return (
    <div data-slot="tags-input-root" className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
      {suggestions ? (
        <Autocomplete
          items={suggestions.filter((item) => !tags.some((tag) => same(tag, item)))}
          value={draft}
          disabled={disabled}
          readOnly={readOnly || full}
          onValueChange={(typed, details) => {
            if (details.reason === 'item-press') {
              add([typed]);
              setDraft('');
            } else if (details.reason === 'input-change' || details.reason === 'input-clear') changeDraft(typed);
          }}
        >
          {box}
          <AutocompleteContent anchor={well} className="data-empty:hidden">
            <AutocompleteList>
              {(item: string) => (
                <AutocompleteItem key={item} value={item}>
                  {item}
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        </Autocomplete>
      ) : (
        box
      )}
      {problem ? (
        <p id={problemId} data-slot="tags-input-error" className="m-0 text-sm leading-5 text-destructive-ink">
          {problem}
        </p>
      ) : null}
    </div>
  );
}

/** The tag turned into a field of its own width. */
function TagEditor({ tag, label, onDone }: { tag: string; label: string; onDone: (word: string | null, refocus: boolean) => void }) {
  const [word, setWord] = useState(tag);
  const done = useRef(false);
  const finish = (result: string | null, refocus: boolean): void => {
    if (done.current) return;
    done.current = true;
    onDone(result, refocus);
  };
  return (
    <span className="grid min-w-8 px-2">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre">
        {word || ' '}
      </span>
      <input
        dir="auto"
        ref={(node) => {
          node?.focus();
          node?.select();
        }}
        aria-label={label}
        value={word}
        size={1}
        onChange={(event) => setWord(event.target.value)}
        onBlur={() => finish(word, false)}
        onKeyDown={(event) => {
          if (isComposing(event) || (event.key !== 'Enter' && event.key !== 'Escape')) return;
          event.preventDefault();
          event.stopPropagation();
          finish(event.key === 'Enter' ? word : null, true);
        }}
        className="col-start-1 row-start-1 w-full min-w-0 border-0 bg-transparent p-0 text-inherit outline-none" // lint-ok: outline - the well around it draws the ring, and the caret shows where you are
      />
    </span>
  );
}

export { TagsInput };
