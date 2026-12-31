import { Field as FieldPrimitive } from '@base-ui/react/field';
import { cva } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';

export type NativeSelectSize = 'sm' | 'default' | 'lg';

// 16px text on touch screens: iOS zooms the page when a smaller field gets focus.
const nativeSelectVariants = cva(
  'sn-well snitt-native-select flex w-full min-w-0 cursor-pointer appearance-none items-center overflow-hidden text-sm text-ellipsis whitespace-nowrap has-[option[value=""]:checked]:text-muted-foreground pointer-coarse:text-base [&[multiple]]:h-auto [&[multiple]]:py-1',
  {
    variants: {
      size: {
        sm: 'h-8 rounded-md ps-2.5 pe-8',
        default: 'h-9 ps-3 pe-9',
        lg: 'h-11 ps-3.5 pe-10 text-base',
      } satisfies Record<NativeSelectSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

export interface NativeSelectProps extends Omit<ComponentProps<'select'>, 'size' | 'className'> {
  /**
   * Height of the field. Match it to the inputs on the same row.
   * @default 'default'
   */
  size?: NativeSelectSize;
  /** Goes on the box around the field, so it sets the width. */
  className?: string;
}

/**
 * The platform’s own picker in our field. It is the one that works best on phones
 * and in long forms. Inside a `Field` it gets its label, hint and error by itself.
 */
function NativeSelect({ size, className, children, ...props }: NativeSelectProps) {
  return (
    <span data-slot="native-select-wrapper" className={cn('group/native-select relative block w-full min-w-0', className)}>
      <FieldPrimitive.Control
        data-slot="native-select"
        className={nativeSelectVariants({ size })}
        // The field has to hear of these too: its label points at this id, and a value set from outside clears its error.
        id={props.id}
        name={props.name}
        disabled={props.disabled}
        value={props.multiple ? undefined : props.value}
        defaultValue={props.multiple ? undefined : props.defaultValue}
        render={<select {...props}>{children}</select>}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 inset-e-2.5 z-1 flex items-center text-muted-foreground group-has-[select[multiple]]/native-select:hidden group-has-[select:disabled]/native-select:opacity-50 group-has-[select:open]/native-select:[&_path:first-of-type]:-rotate-90 group-has-[select:open]/native-select:[&_path:last-of-type]:rotate-90"
      >
        <AnimatedIcon name="chevron" active={false} />
      </span>
    </span>
  );
}

/** One choice. A `value=""` row reads as the placeholder while it is chosen. */
function NativeSelectOption(props: ComponentProps<'option'>) {
  return <option data-slot="native-select-option" {...props} />;
}

/** Choices under a shared heading, given as `label`. */
function NativeSelectOptGroup(props: ComponentProps<'optgroup'>) {
  return <optgroup data-slot="native-select-opt-group" {...props} />;
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption, nativeSelectVariants };
