'use client';

import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import type { ComponentProps, ReactElement } from 'react';
import { cn } from '../../lib/utils.ts';

export type ButtonGroupOrientation = 'horizontal' | 'vertical';

const buttonGroupVariants = cva(
  [
    'isolate w-fit max-w-full items-stretch',
    // A field takes the room that is left, and gives way first on a small screen.
    'has-[>[data-slot=input]]:w-full [&>[data-slot=input]]:min-w-0 [&>[data-slot=input]]:flex-1',
    // Groups inside a group are separate blocks.
    'has-[>[data-slot=button-group]]:gap-2',
    // The part whose menu is open comes loose from the block, and its arrow turns over.
    '*:data-popup-open:sn-loose',
    // These have no transition of their own for the step a press next to them gives.
    '[&>:is([data-slot=input],[data-slot=button-group-text])]:[transition:translate_var(--spring-pop),border-color_120ms_ease]',
    '[&>[aria-haspopup]_svg]:[transition:rotate_var(--spring-move)] [&>[data-popup-open]_svg]:rotate-180',
    'motion-reduce:[&>[aria-haspopup]_svg]:transition-none',
  ],
  {
    variants: {
      orientation: {
        // Around the loose part the neighbours turn their outer corners to it. An
        // open popup puts a focus guard on each side of its trigger.
        horizontal: [
          'sn-cut-x [&>:has(+[data-popup-open])]:rounded-e-lg! [&>[data-popup-open]+*]:rounded-s-lg!',
          '[&>:has(+[data-base-ui-focus-guard]+[data-popup-open])]:rounded-e-lg! [&>[data-popup-open]+[data-base-ui-focus-guard]+*]:rounded-s-lg!',
          '[&>[data-popup-open]:not(:has(~[data-slot]))]:translate-x-0.5 rtl:[&>[data-popup-open]:not(:has(~[data-slot]))]:-translate-x-0.5',
        ],
        vertical: [
          'sn-cut-y [&>:has(+[data-popup-open])]:rounded-b-lg! [&>[data-popup-open]+*]:rounded-t-lg!',
          '[&>:has(+[data-base-ui-focus-guard]+[data-popup-open])]:rounded-b-lg! [&>[data-popup-open]+[data-base-ui-focus-guard]+*]:rounded-t-lg!',
          '[&>[data-popup-open]:not(:has(~[data-slot]))]:translate-y-0.5',
        ],
      } satisfies Record<ButtonGroupOrientation, string | string[]>,
    },
    defaultVariants: { orientation: 'horizontal' },
  },
);

export interface ButtonGroupProps extends ComponentProps<'div'> {
  /**
   * Which way the parts run.
   * @default 'horizontal'
   */
  orientation?: ButtonGroupOrientation;
}

/**
 * Buttons, fields and text that belong together, cut from one block. Pressing a
 * button opens the cuts around it. Name the group with `aria-label`.
 */
function ButtonGroup({ orientation = 'horizontal', className, ...props }: ButtonGroupProps) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(buttonGroupVariants({ orientation }), className)}
      {...props}
    />
  );
}

export interface ButtonGroupTextProps extends Omit<ComponentProps<'span'>, 'className'> {
  /** Another element instead of a `span`, for example `render={<label htmlFor="url" />}`. */
  render?: ReactElement;
  className?: string;
}

/** A fixed piece of the block that is not a button, such as a unit or a prefix. */
function ButtonGroupText({ render, ref, className, ...props }: ButtonGroupTextProps) {
  return useRender({
    defaultTagName: 'span',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'button-group-text',
      className: cn(
        "flex shrink-0 items-center gap-2 rounded-lg border border-transparent bg-block px-3 text-sm whitespace-nowrap text-muted-foreground [&_svg:not([class*='size-'])]:size-4",
        className,
      ),
      ...props,
    },
  });
}

export { ButtonGroup, ButtonGroupText, buttonGroupVariants };
