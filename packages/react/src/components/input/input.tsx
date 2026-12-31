'use client';

import { Input as InputPrimitive } from '@base-ui/react/input';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.ts';

export type InputSize = 'sm' | 'default' | 'lg';

// 16px text on touch screens: iOS zooms the page when a smaller field gets focus.
const inputVariants = cva(
  'sn-well w-full min-w-0 text-sm placeholder:text-muted-foreground pointer-coarse:text-base',
  {
    variants: {
      size: {
        sm: 'h-8 rounded-md px-2.5',
        default: 'h-9 px-3',
        lg: 'h-11 px-3.5 text-base',
      } satisfies Record<InputSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

export interface InputProps extends Omit<InputPrimitive.Props, 'className' | 'size'> {
  /**
   * Height of the field. Match it to the buttons on the same row.
   * @default 'default'
   */
  size?: InputSize;
  className?: string;
}

/** A single line of text. Inside a `Field` it gets its label, hint and error by itself. */
function Input({ size, className, ...props }: InputProps) {
  return <InputPrimitive data-slot="input" className={cn(inputVariants({ size }), className)} {...props} />;
}

export { Input, inputVariants };
