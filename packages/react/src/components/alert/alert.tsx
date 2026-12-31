'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import { cva } from 'class-variance-authority';
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { createContext, use, useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { leaveFocus } from '../../lib/focus.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type AlertTone = 'neutral' | 'info' | 'success' | 'warning' | 'destructive';

const defaultLabels = { close: 'Dismiss' };

/** The part that carries the tone. The message beside it stays quiet, so it can be read. */
const markVariants = cva('grid w-11 shrink-0 content-start justify-items-center rounded-xl border border-transparent pt-3.5', {
  variants: {
    tone: {
      neutral: 'bg-foreground text-background',
      info: 'bg-info text-info-foreground',
      success: 'bg-success text-success-foreground',
      warning: 'bg-warning text-warning-foreground',
      destructive: 'bg-destructive text-destructive-foreground',
    } satisfies Record<AlertTone, string>,
  },
});

/** Without an icon there is no such part, and the title says it. */
const INKS: Record<AlertTone, string> = {
  neutral: '',
  info: '[--alert-ink:var(--color-info-ink)]',
  success: '[--alert-ink:var(--color-success-ink)]',
  warning: '[--alert-ink:var(--color-warning-ink)]',
  destructive: '[--alert-ink:var(--color-destructive-ink)]',
};

/*
 * The tone is there first and the message slides out from behind it. It goes back
 * the same way. Only the window moves; the words stand still and stay sharp.
 */
const UNFOLD = [
  '[clip-path:inset(-4px_round_calc(var(--radius)*1.4))] [transition:clip-path_var(--spring-settle)]',
  'group-data-starting-style/alert:[clip-path:inset(0_calc(100%-2.75rem)_0_0_round_calc(var(--radius)*1.4))]',
  'group-data-ending-style/alert:[clip-path:inset(0_calc(100%-2.75rem)_0_0_round_calc(var(--radius)*1.4))]',
  'rtl:group-data-starting-style/alert:[clip-path:inset(0_0_0_calc(100%-2.75rem)_round_calc(var(--radius)*1.4))]',
  'rtl:group-data-ending-style/alert:[clip-path:inset(0_0_0_calc(100%-2.75rem)_round_calc(var(--radius)*1.4))]',
  'group-data-ending-style/alert:[transition:clip-path_200ms_var(--ease-snap)]',
  'motion-reduce:[clip-path:none]! motion-reduce:transition-none!',
].join(' ');

const ICONS: Record<AlertTone, typeof InfoIcon> = {
  neutral: InfoIcon,
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  destructive: CircleAlertIcon,
};

const AlertContext = createContext<() => void>(() => undefined);

export interface AlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  /**
   * What kind of news it is. It sets the colour and the icon of the part in front.
   * @default 'neutral'
   */
  tone?: AlertTone;
  /** Your own icon. `null` leaves it out. */
  icon?: ReactNode;
  /**
   * Whether it shows. Keep the alert in the tree and switch this, and it opens
   * its own space and is read out. An alert that is there from the start does
   * not move.
   */
  open?: boolean;
  /**
   * Whether it starts out showing.
   * @default true
   */
  defaultOpen?: boolean;
  /** Called when `AlertClose` dismisses it. */
  onOpenChange?: (open: boolean) => void;
}

/** A message that belongs to the page or the form around it, and stays there. */
function Alert({
  tone = 'neutral',
  icon,
  open,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ref,
  ...props
}: AlertProps) {
  const [shown, setShown] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const box = useRef<HTMLDivElement | null>(null);
  const was = useRef(shown);
  const Icon = ICONS[tone];

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // Text that was not there before is not read by itself, wherever it appears.
  useEffect(() => {
    const before = was.current;
    was.current = shown;
    if (before || !shown) return;
    const words = [...(box.current?.querySelectorAll('[data-slot=alert-title], [data-slot=alert-description]') ?? [])]
      .map((node) => node.textContent)
      .join(' ');
    announce(words || (box.current?.textContent ?? ''), tone === 'destructive' ? 'assertive' : 'polite');
  }, [shown, tone]);

  return (
    <Collapsible.Root open={shown} className="contents">
      <Collapsible.Panel
        data-slot="alert-panel"
        className="group/alert h-(--collapsible-panel-height) w-full overflow-clip [transition:height_var(--spring-settle),opacity_200ms_ease] data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:[transition:height_200ms_var(--ease-snap)_60ms,opacity_110ms_ease] data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:[transition:opacity_150ms_ease]"
      >
        <AlertContext
          value={() => {
            leaveFocus(box.current);
            setShown(false);
          }}
        >
          <div
            data-slot="alert"
            data-tone={tone}
            className={cn('sn-cut-x items-stretch text-sm', UNFOLD, className)}
            ref={mergeRefs(box, ref)}
            {...props}
          >
            {icon === null ? null : (
              <span
                data-slot="alert-icon"
                aria-hidden="true"
                className={cn(markVariants({ tone }), '[&_svg]:size-4')}
              >
                <span className="[transition:scale_var(--spring-loose)_60ms] group-data-starting-style/alert:scale-50 motion-reduce:scale-100!">{icon ?? <Icon />}</span>
              </span>
            )}
            <div
              data-slot="alert-message"
              className={cn(
                'relative grid min-w-0 flex-1 content-center gap-0.5 rounded-xl border border-transparent bg-block px-3.5 py-3 wrap-anywhere text-secondary-foreground has-data-[slot=alert-close]:pe-11',
                icon === null && INKS[tone],
              )}
            >
              {children}
            </div>
          </div>
        </AlertContext>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

/** What happened, in a few words. */
function AlertTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('leading-5 font-medium text-balance text-(--alert-ink,inherit)', className)}
      {...props}
    />
  );
}

/** What it means and what to do about it. */
function AlertDescription({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-description" className={cn('leading-5 text-pretty', className)} {...props} />;
}

/** The buttons or links that deal with it, under the words. */
function AlertAction({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-action" className={cn('mt-2 flex flex-wrap items-center gap-2', className)} {...props} />;
}

/** Dismisses the alert. Put it inside `Alert`, after the words. */
function AlertClose({ className, onClick, ...props }: ComponentProps<'button'>) {
  const close = use(AlertContext);
  const labels = useLabels('alert', defaultLabels);
  return (
    <button
      type="button"
      data-slot="alert-close"
      aria-label={labels.close}
      className={cn(
        buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
        'absolute inset-e-2.5 top-2.5 hover:bg-background/60',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) close();
      }}
      {...props}
    >
      <XIcon aria-hidden="true" />
    </button>
  );
}

export { Alert, AlertAction, AlertClose, AlertDescription, AlertTitle };
