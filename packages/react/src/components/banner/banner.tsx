'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import { cva } from 'class-variance-authority';
import { XIcon } from 'lucide-react';
import { createContext, use, useEffect, useRef, type ComponentProps } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { leaveFocus } from '../../lib/focus.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type BannerTone = 'neutral' | 'info' | 'success' | 'warning' | 'destructive';

const defaultLabels = { banner: 'Announcement', close: 'Dismiss' };

const bannerVariants = cva(
  'flex w-full items-center border border-transparent ps-4 text-sm leading-5 font-medium not-has-data-[slot=banner-close]:pe-4',
  {
    variants: {
      tone: {
        neutral: 'bg-foreground text-background',
        info: 'bg-info text-info-foreground',
        success: 'bg-success text-success-foreground',
        warning: 'bg-warning text-warning-foreground',
        destructive: 'bg-destructive text-destructive-foreground',
      } satisfies Record<BannerTone, string>,
    },
    defaultVariants: { tone: 'neutral' },
  },
);

const BannerContext = createContext<() => void>(() => undefined);

export interface BannerProps extends ComponentProps<'div'> {
  /**
   * What kind of news it is.
   * @default 'neutral'
   */
  tone?: BannerTone;
  /** Whether it shows. Keep this in your own storage to remember a dismissal. */
  open?: boolean;
  /**
   * Whether it starts out showing.
   * @default true
   */
  defaultOpen?: boolean;
  /** Called when `BannerClose` dismisses it. */
  onOpenChange?: (open: boolean) => void;
}

/** One message across the top of a page or a section. The page moves down to make room. */
function Banner({ tone = 'neutral', open, defaultOpen = true, onOpenChange, className, children, ref, ...props }: BannerProps) {
  const [shown, setShown] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const box = useRef<HTMLDivElement | null>(null);
  const labels = useLabels('banner', defaultLabels);
  const was = useRef(shown);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // News that arrives while someone is on the page is not read by itself.
  useEffect(() => {
    const before = was.current;
    was.current = shown;
    if (before || !shown) return;
    const content = box.current?.querySelector('[data-slot=banner-content]') ?? box.current;
    const words = [...(content?.childNodes ?? [])].map((node) => node.textContent).join(' ');
    announce(words, tone === 'destructive' ? 'assertive' : 'polite');
  }, [shown, tone]);

  return (
    <Collapsible.Root open={shown} className="contents">
      {/* The message is held against the bottom of the window, so it slides out from the top edge. */}
      <Collapsible.Panel
        data-slot="banner-panel"
        className="group/banner flex h-(--collapsible-panel-height) w-full flex-col justify-end overflow-clip [transition:height_260ms_var(--ease-drawer),opacity_160ms_ease] data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:[transition:height_180ms_var(--ease-drawer),opacity_180ms_ease] data-starting-style:h-0 motion-reduce:[transition:opacity_150ms_ease] motion-reduce:data-starting-style:opacity-0"
      >
        <BannerContext
          value={() => {
            leaveFocus(box.current);
            setShown(false);
          }}
        >
          <div
            role="region"
            aria-label={labels.banner}
            data-slot="banner"
            data-tone={tone}
            className={cn(
              'shrink-0',
              bannerVariants({ tone }),
              // It comes off the top edge as a loose piece and squares up where it lands.
              '[transition:border-radius_var(--spring-loose)] group-data-ending-style/banner:rounded-b-[calc(var(--radius)*2)] group-data-starting-style/banner:rounded-b-[calc(var(--radius)*2)] motion-reduce:transition-none',
              className,
            )}
            ref={mergeRefs(box, ref)}
            {...props}
          >
            {children}
          </div>
        </BannerContext>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

/** The message and its action, centred. */
function BannerContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="banner-content"
      className={cn(
        'flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-pretty wrap-anywhere sm:justify-center',
        className,
      )}
      {...props}
    />
  );
}

/** Dismisses the banner. Put it last. */
function BannerClose({ className, onClick, ...props }: ComponentProps<'button'>) {
  const close = use(BannerContext);
  const labels = useLabels('banner', defaultLabels);
  return (
    <button
      type="button"
      data-slot="banner-close"
      aria-label={labels.close}
      className={cn(
        'ms-3 flex w-11 shrink-0 cursor-pointer items-center justify-center self-stretch [border-inline-start:max(1px,var(--cut,2px))_solid_var(--background)] transition-[opacity] duration-120 hover:opacity-80 [&_svg]:size-4',
        '-outline-offset-4 outline-current focus-visible:outline-2',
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

export { Banner, BannerClose, BannerContent };
