'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { useRender } from '@base-ui/react/use-render';
import { createContext, use, useEffect, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Swap } from '../swap/swap.tsx';
import { buttonVariants } from './variants.ts';

export type ButtonVariant =
  | 'default'
  | 'soft'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'link'
  | 'destructive'
  | 'destructive-soft';

export type ButtonSize = 'xs' | 'sm' | 'default' | 'lg' | 'icon-xs' | 'icon-sm' | 'icon' | 'icon-lg';

const defaultLabels = { loading: 'Loading' };

/** Whether the button around an icon is waiting. */
const LoadingContext = createContext(false);

interface ButtonStyleProps {
  /**
   * How much the button stands out. Keep `default` for the one main action on
   * a screen.
   * @default 'default'
   */
  variant?: ButtonVariant;
  /**
   * Height and padding. The `icon` sizes are square and need an `aria-label`.
   * @default 'default'
   */
  size?: ButtonSize;
  className?: string;
}

export interface ButtonProps
  extends ButtonStyleProps, Omit<ButtonPrimitive.Props, 'className'> {
  /**
   * Shows a spinner, ignores presses and keeps the width. The button stays
   * focusable, so a keyboard user does not lose their place.
   * @default false
   */
  loading?: boolean;
  /**
   * Announced when loading starts, and shown beside the spinner if you set it.
   * Without it the label is hidden behind the spinner.
   */
  loadingText?: string;
}

/** Runs an action. For something that navigates, use `LinkButton`. */
function Button({
  variant,
  size,
  className,
  loading = false,
  loadingText,
  disabled = false,
  focusableWhenDisabled = false,
  children,
  ...props
}: ButtonProps) {
  const labels = useLabels('button', defaultLabels);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (loading) announce(loadingText ?? labels.loading);
  }, [loading, loadingText, labels.loading]);

  return (
    <ButtonPrimitive
      data-slot="button"
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={loading || focusableWhenDisabled}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loadingText ? (
        <Swap value={loading} className="gap-[inherit]">
          {loading ? <Spinner label="" /> : null}
          {loading ? loadingText : children}
        </Swap>
      ) : (
        <LoadingContext value={loading}>
          {/*
           * While it loads, the label keeps its space and its name; only the ink is gone. With a
           * `ButtonIcon` this box steps aside, and the icon makes way for the spinner instead.
           */}
          <span className="has-data-[slot=button-icon]:contents has-data-[slot=button-icon]:bg-inherit has-data-[slot=button-icon]:[border-radius:inherit] inline-flex grow items-center gap-[inherit] [justify-content:inherit] transition-[opacity,filter,scale] duration-150 in-aria-busy:scale-95 in-aria-busy:opacity-0 in-aria-busy:blur-[2px] motion-reduce:scale-100">
            {children}
          </span>
          {loading ? (
            <span className="absolute inset-0 grid place-items-center [[data-slot=button]:has([data-slot=button-icon])>&]:hidden transition-[opacity,scale] duration-150 starting:scale-50 starting:opacity-0">
              <Spinner label="" />
            </span>
          ) : null}
        </LoadingContext>
      )}
    </ButtonPrimitive>
  );
}

export interface ButtonIconProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The icon. */
  children: ReactNode;
  /**
   * Which end of the button it is cut from. Put it before the words for `start`
   * and after them for `end`.
   * @default 'start'
   */
  side?: 'start' | 'end';
}

/**
 * The icon in a piece of its own, cut from the button. Pressing the button opens
 * the cut, and while it loads the spinner takes the place of the icon. For the
 * variants with a fill.
 */
function ButtonIcon({ side = 'start', className, children, ...props }: ButtonIconProps) {
  const loading = use(LoadingContext);
  return (
    <span
      data-slot="button-icon"
      data-side={side}
      aria-hidden="true"
      className={cn(
        '-my-px grid w-(--snitt-size) shrink-0 place-items-center self-stretch border border-transparent bg-inherit [border-radius:inherit]',
        side === 'start' ? '-ms-px me-1 rounded-e-cut' : 'ms-1 -me-px rounded-s-cut',
        className,
      )}
      {...props}
    >
      <Swap value={loading} effect="pop">
        {loading ? <Spinner label="" /> : children}
      </Swap>
    </span>
  );
}

export interface LinkButtonProps extends ButtonStyleProps, Omit<ComponentProps<'a'>, 'className'> {
  /** Your router's link, for example `render={<Link to="/billing" />}`. */
  render?: ReactElement;
}

/** A link that looks like a button. It opens in a new tab, copies and reads as a link. */
function LinkButton({ variant, size, className, render, ref, ...props }: LinkButtonProps) {
  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'link-button',
      className: cn(buttonVariants({ variant, size }), 'no-underline', className),
      ...props,
    },
  });
}

export { Button, ButtonIcon, buttonVariants, LinkButton };
