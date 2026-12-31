'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckboxGroup as CheckboxGroupPrimitive } from '@base-ui/react/checkbox-group';
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { createContext, use, useCallback, useId, useLayoutEffect, useMemo, useState, type ComponentProps, type ReactElement } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

export type ChoiceCardLayout = 'vertical' | 'grid';

interface GroupShape {
  multiple: boolean;
  name: string | undefined;
}

const GroupContext = createContext<GroupShape>({ multiple: false, name: undefined });

interface CardShape {
  titleId: string;
  descriptionId: string;
  register: (part: 'title' | 'description', present: boolean) => void;
}

const CardContext = createContext<CardShape | null>(null);

type ChoiceValue<Multiple extends boolean> = Multiple extends true ? string[] : string;

export interface ChoiceCardGroupProps<Multiple extends boolean = false>
  extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /**
   * Lets several cards be chosen. They act as checkboxes, and the value is a list.
   * @default false
   */
  multiple?: Multiple;
  /** The chosen value, or values with `multiple`, when you control it. */
  value?: ChoiceValue<Multiple>;
  /** What is chosen at first. */
  defaultValue?: ChoiceValue<Multiple>;
  /** Called with the new value, or values with `multiple`. */
  onValueChange?: (value: ChoiceValue<Multiple>) => void;
  /**
   * `vertical` stacks the cards. `grid` puts them side by side where there is room.
   * @default 'vertical'
   */
  layout?: ChoiceCardLayout;
  /** The name of the value when a form is submitted. */
  name?: string;
  /**
   * Stops every card from being changed.
   * @default false
   */
  disabled?: boolean;
  /**
   * A form cannot be sent until one is chosen. For single choice.
   * @default false
   */
  required?: boolean;
  /** Base UI's way to render the group as another element, such as a `FieldSet`. */
  render?: ReactElement;
  className?: string;
}

/** Cards to pick from, cut from one block. The chosen one comes loose. */
function ChoiceCardGroup<Multiple extends boolean = false>({
  multiple,
  value,
  defaultValue,
  onValueChange,
  layout = 'vertical',
  name,
  disabled,
  required,
  className,
  ref,
  ...props
}: ChoiceCardGroupProps<Multiple>) {
  const [own, setOwn] = useState<string | string[] | null>(defaultValue ?? (multiple ? [] : null));
  const [initial] = useState(own);
  // A form reset puts the hidden inputs back, so what is shown has to go with them.
  const watchForm = useCallback((node: HTMLElement | null) => {
    const form = node?.closest('form');
    if (!form) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) setOwn(initial);
    };
    form.addEventListener('reset', restore);
    return () => form.removeEventListener('reset', restore);
  }, [initial]);
  // `mergeRefs` only keeps the refs, to hand them the element later. Nothing is read while rendering.
  // eslint-disable-next-line react/refs
  const refs = useMemo(() => mergeRefs<HTMLDivElement>(watchForm, ref), [watchForm, ref]);
  const change = (next: string | string[], canceled: boolean): void => {
    (onValueChange as ((value: string | string[]) => void) | undefined)?.(next);
    if (!canceled) setOwn(next);
  };
  const shape = useMemo(() => ({ multiple: Boolean(multiple), name }), [multiple, name]);
  const shared = {
    'data-slot': 'choice-card-group',
    'data-layout': layout,
    className: cn('snitt-choices min-w-0', className),
    disabled,
    ref: refs,
    ...props,
  };
  return (
    <GroupContext value={shape}>
      {multiple ? (
        <CheckboxGroupPrimitive
          {...shared}
          value={(value ?? own) as string[]}
          onValueChange={(next, details) => change(next, details.isCanceled)}
        />
      ) : (
        <RadioGroupPrimitive<string>
          {...shared}
          name={name}
          required={required}
          value={(value === undefined ? own : value) as string}
          onValueChange={(next, details) => change(next, details.isCanceled)}
        />
      )}
    </GroupContext>
  );
}

export interface ChoiceCardProps extends Omit<RadioPrimitive.Root.Props<string>, 'className' | 'value' | 'render' | 'nativeButton'> {
  /** What the group reports when this card is chosen. */
  value: string;
  className?: string;
}

/** One card. All of it is the radio or checkbox, so put nothing clickable inside. */
function ChoiceCard({ value, className, children, ...props }: ChoiceCardProps) {
  const { multiple, name } = use(GroupContext);
  const id = useId();
  const [parts, setParts] = useState({ title: false, description: false });
  const card = useMemo<CardShape>(
    () => ({
      titleId: `${id}title`,
      descriptionId: `${id}description`,
      register: (part, present) => setParts((current) => ({ ...current, [part]: present })),
    }),
    [id],
  );

  const shared = {
    'data-slot': 'choice-card',
    value,
    // Named by its title; the rest is the description, not part of the name.
    'aria-labelledby': parts.title ? card.titleId : undefined,
    'aria-describedby': parts.description ? card.descriptionId : undefined,
    render: <div />,
    className: cn(
      'snitt-choice sn-focus-inset relative flex min-w-0 cursor-pointer items-start gap-6.5 border border-transparent py-4 ps-[calc(var(--spacing)*3-1px)] pe-4 text-start text-sm text-secondary-foreground select-none',
      'data-readonly:cursor-default data-disabled:cursor-not-allowed data-disabled:opacity-50',
      'forced-colors:border-[CanvasText] forced-colors:data-checked:border-2 forced-colors:data-checked:border-[Highlight]',
      className,
    ),
    ...props,
  };
  const content = (
    <>
      <span
        aria-hidden="true"
        data-slot="choice-card-mark"
        className={cn('snitt-choice-mark', multiple ? 'rounded-sm' : 'rounded-full')}
      >
        <svg viewBox="0 0 20 20" fill="none" className="size-5">
          <path
            d="M4.75 10.5L8.25 14L15.25 6.5"
            pathLength="1"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 2"
          />
        </svg>
      </span>
      <span className="grid min-w-0 flex-1 gap-1">{children}</span>
    </>
  );

  return (
    <CardContext value={card}>
      {/* The wrapper holds the hidden input too, so the block is cut between wrappers. */}
      <div data-slot="choice-card-item" className="snitt-choice-item grid min-w-0">
        {multiple ? (
          <CheckboxPrimitive.Root {...shared} name={name}>
            {content}
          </CheckboxPrimitive.Root>
        ) : (
          <RadioPrimitive.Root<string> {...shared}>{content}</RadioPrimitive.Root>
        )}
      </div>
    </CardContext>
  );
}

function useRegistered(part: 'title' | 'description'): string | undefined {
  const card = use(CardContext);
  const register = card?.register;
  useLayoutEffect(() => {
    register?.(part, true);
    return () => register?.(part, false);
  }, [register, part]);
  return part === 'title' ? card?.titleId : card?.descriptionId;
}

/** The name of the choice. */
function ChoiceCardTitle({ className, ...props }: ComponentProps<'span'>) {
  const id = useRegistered('title');
  return (
    <span
      id={id}
      data-slot="choice-card-title"
      className={cn('block leading-5 font-medium text-pretty wrap-anywhere text-foreground', className)}
      {...props}
    />
  );
}

/** What it means: delivery time, what is included, a price. */
function ChoiceCardDescription({ className, ...props }: ComponentProps<'span'>) {
  const id = useRegistered('description');
  return (
    <span
      id={id}
      data-slot="choice-card-description"
      className={cn('block leading-5 text-pretty wrap-anywhere text-muted-foreground', className)}
      {...props}
    />
  );
}

export { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle };
