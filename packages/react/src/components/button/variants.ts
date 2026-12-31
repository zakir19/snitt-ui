/*
 * No 'use client' here, so a server component can call this to style its own
 * link or label. Everything that button.tsx exports belongs to the browser.
 */
import { cva } from 'class-variance-authority';
import type { ButtonSize, ButtonVariant } from './button.tsx';

export const buttonVariants = cva(
  [
    'sn-press sn-focus sn-target relative inline-flex shrink-0 cursor-pointer items-center justify-center border border-transparent font-medium whitespace-nowrap select-none',
    'disabled:cursor-not-allowed disabled:opacity-50 not-aria-busy:aria-disabled:cursor-not-allowed not-aria-busy:aria-disabled:opacity-50',
    'aria-busy:cursor-progress',
    // With a `ButtonIcon` it is two pieces. The side with the icon has no padding of its own.
    'has-data-[slot=button-icon]:snitt-button-cut has-[[data-slot=button-icon][data-side=start]]:ps-0 has-[[data-slot=button-icon][data-side=end]]:pe-0',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground not-aria-disabled:hover:bg-primary-hover data-popup-open:bg-primary-hover',
        soft: 'bg-block text-primary-ink not-aria-disabled:hover:bg-block-hover data-popup-open:bg-block-hover',
        secondary:
          'bg-block text-secondary-foreground not-aria-disabled:hover:bg-block-hover data-popup-open:bg-block-hover',
        outline:
          'border-input bg-card text-card-foreground not-aria-disabled:hover:bg-accent data-popup-open:bg-accent',
        ghost:
          'text-foreground not-aria-disabled:hover:bg-accent not-aria-disabled:hover:text-accent-foreground data-popup-open:bg-accent',
        link: 'text-primary-ink underline-offset-4 not-aria-disabled:hover:underline',
        destructive:
          'bg-destructive text-destructive-foreground not-aria-disabled:hover:bg-destructive-hover',
        // Quiet until you reach for it. Then it shows what it is.
        'destructive-soft':
          'bg-block text-destructive-ink not-aria-disabled:hover:bg-destructive not-aria-disabled:hover:text-destructive-foreground data-popup-open:bg-block-hover',
      } satisfies Record<ButtonVariant, string>,
      size: {
        xs: "[--snitt-size:calc(var(--spacing)*6)] h-6 gap-1 rounded-sm px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: '[--snitt-size:calc(var(--spacing)*8)] h-8 gap-1.5 rounded-md px-3 text-sm',
        default: '[--snitt-size:calc(var(--spacing)*9)] h-9 gap-2 rounded-lg px-3.5 text-sm',
        lg: "[--snitt-size:calc(var(--spacing)*11)] h-11 gap-2 rounded-lg px-5 text-base [&_svg:not([class*='size-'])]:size-5",
        'icon-xs': "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3.5",
        'icon-sm': 'size-8 rounded-md',
        icon: 'size-9 rounded-lg',
        'icon-lg': "size-11 rounded-lg [&_svg:not([class*='size-'])]:size-5",
      } satisfies Record<ButtonSize, string>,
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
