'use client';

import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion';
import { ChevronDownIcon } from 'lucide-react';
import { createContext, use } from 'react';
import { cn } from '../../lib/utils.ts';

export type AccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;

const HeadingContext = createContext<AccordionHeadingLevel>(3);

export interface AccordionProps extends Omit<AccordionPrimitive.Root.Props, 'className'> {
  /**
   * The level of every row’s heading. Pick the one that fits under the heading
   * above the accordion.
   * @default 3
   */
  headingLevel?: AccordionHeadingLevel;
  /**
   * Lets the browser’s own page search look inside closed rows and open the
   * one that matches.
   * @default true
   */
  hiddenUntilFound?: boolean;
  className?: string;
}

/**
 * Rows that open to show more, cut from one block. Set `multiple` to let
 * several stay open.
 */
function Accordion({ headingLevel = 3, hiddenUntilFound = true, className, ...props }: AccordionProps) {
  return (
    <HeadingContext value={headingLevel}>
      <AccordionPrimitive.Root
        data-slot="accordion"
        hiddenUntilFound={hiddenUntilFound}
        className={cn('snitt-accordion w-full min-w-0', className)}
        {...props}
      />
    </HeadingContext>
  );
}

export interface AccordionItemProps extends Omit<AccordionPrimitive.Item.Props, 'className'> {
  className?: string;
}

/** One row and what it opens. */
function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={cn('min-w-0', className)} {...props} />;
}

export interface AccordionTriggerProps extends Omit<AccordionPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** The heading of a row. It is a button that opens and closes it. */
function AccordionTrigger({ className, children, ...props }: AccordionTriggerProps) {
  const level = use(HeadingContext);
  const Heading = `h${level}` as const;
  return (
    <AccordionPrimitive.Header data-slot="accordion-header" className="m-0 flex rounded-[inherit]" render={<Heading />}>
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'sn-focus-inset group/trigger flex min-h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-[inherit] px-4 py-2.5 text-start text-sm font-medium',
          '[transition:background-color_120ms_ease] not-data-disabled:hover:bg-block-hover not-data-disabled:active:bg-block-hover',
          'data-disabled:cursor-not-allowed data-disabled:opacity-50',
          "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          className,
        )}
        {...props}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2 break-words">{children}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="text-muted-foreground [transition:rotate_var(--spring-pop)] group-data-panel-open/trigger:rotate-180 motion-reduce:transition-none"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export interface AccordionContentProps extends Omit<AccordionPrimitive.Panel.Props, 'className'> {
  /** Classes for the box around your content, inside the part that changes height. */
  className?: string;
}

/** What a row shows when it is open. */
function AccordionContent({ className, children, ...props }: AccordionContentProps) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className={cn(
        'group/panel h-(--accordion-panel-height) overflow-clip [transition:height_var(--spring-settle)] motion-reduce:transition-none',
        'data-starting-style:h-0 data-ending-style:h-0 data-ending-style:[transition:height_200ms_var(--ease-snap)]',
      )}
      {...props}
    >
      {/* The wrapper stays put: Base UI reads the panel's scroll height, and content moved up does not count. */}
      <div className="flow-root">
        <div
          className={cn(
            'px-4 pt-1 pb-4 text-sm [transition:opacity_200ms_ease_60ms,translate_var(--spring-settle)]',
            'group-data-starting-style/panel:-translate-y-2 group-data-starting-style/panel:opacity-0',
            'group-data-ending-style/panel:opacity-0 group-data-ending-style/panel:[transition:opacity_120ms_ease]',
            'motion-reduce:translate-none!',
            className,
          )}
        >
          {children}
        </div>
      </div>
    </AccordionPrimitive.Panel>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
