import { cloneElement, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';

/** A hook-free `render`, so every part of the card still renders on the server. */
function element(
  tag: 'div' | 'a',
  render: ReactElement | undefined,
  { className, ...props }: { className: string; children?: ReactNode } & Record<string, unknown>,
): ReactElement {
  if (render) {
    const own = render.props as { className?: string };
    return cloneElement(render, { ...props, className: cn(className, own.className) } as object);
  }
  const Tag = tag as 'div';
  return <Tag className={className} {...props} />;
}

/**
 * A surface for one subject. With a `CardLink` in it the whole card is the
 * target: it rounds off under the pointer and gives when pressed.
 */
function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'relative flex min-w-0 flex-col gap-3 rounded-xl border border-transparent bg-card py-5 text-card-foreground in-data-[slot=card-group]:rounded-cut',
        'has-data-[slot=card-footer]:pb-0',
        // Only a card with a link in it answers.
        'has-data-[slot=card-link]:[transition:border-radius_var(--spring-loose),scale_var(--spring-pop),background-color_160ms]',
        'has-data-[slot=card-link]:hover:rounded-[calc(var(--radius)*2.4)] has-data-[slot=card-link]:hover:bg-[color-mix(in_oklab,var(--color-card),var(--color-foreground)_3%)]',
        'has-[[data-slot=card-link]:active]:scale-[0.985] has-[[data-slot=card-link]:active]:rounded-[calc(var(--radius)*2.4)]',
        'motion-reduce:has-data-[slot=card-link]:[transition:background-color_160ms] motion-reduce:has-[[data-slot=card-link]:active]:scale-100',
        'has-[[data-slot=card-link]:focus-visible]:outline-2 has-[[data-slot=card-link]:focus-visible]:outline-offset-2 has-[[data-slot=card-link]:focus-visible]:outline-ring has-[[data-slot=card-link]:focus-visible]:outline-solid',
        // In a group the ring is inside the card, with the group’s corners so none of it is cut off.
        'in-data-[slot=card-group]:has-[[data-slot=card-link]:focus-visible]:rounded-xl in-data-[slot=card-group]:has-[[data-slot=card-link]:focus-visible]:-outline-offset-2',
        // Anything else you can press stays above the stretched link.
        'has-data-[slot=card-link]:[&_:is(a,button,input,select,textarea,label,summary):not([data-slot=card-link])]:relative has-data-[slot=card-link]:[&_:is(a,button,input,select,textarea,label,summary):not([data-slot=card-link])]:z-1',
        className,
      )}
      {...props}
    />
  );
}

/** The top of the card: title, description and, at the end, an action. */
function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn('grid auto-rows-min grid-cols-[minmax(0,1fr)] items-start gap-x-3 gap-y-1 px-5 has-data-[slot=card-action]:grid-cols-[minmax(0,1fr)_auto]', className)}
      {...props}
    />
  );
}

export interface CardTitleProps extends ComponentProps<'div'> {
  /** The heading level that fits the page, for example `render={<h3 />}`. */
  render?: ReactElement;
}

/** What the card is about. */
function CardTitle({ className, render, ...props }: CardTitleProps) {
  return element('div', render, {
    'data-slot': 'card-title',
    className: cn('text-base leading-snug font-semibold text-balance wrap-anywhere', className),
    ...props,
  });
}

/** A line or two under the title. */
function CardDescription({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-description" className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

/** A button or menu in the top corner, at the end of the header. */
function CardAction({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      // Pulled out by the padding of a quiet button, so its icon or text lines up with the title and the edge.
      className={cn('col-start-2 row-span-2 row-start-1 -me-2 -mt-1 flex items-center gap-1 justify-self-end', className)}
      {...props}
    />
  );
}

/** The body of the card. */
function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('px-5 text-sm', className)} {...props} />;
}

/** The bottom of the card, sliced off from the rest. */
function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "relative mt-auto flex flex-wrap items-center gap-2 px-5 py-4 text-sm before:absolute before:inset-x-0 before:top-0 before:content-[''] before:sn-slice",
        className,
      )}
      {...props}
    />
  );
}

export interface CardLinkProps extends ComponentProps<'a'> {
  /** Your router’s link, for example `render={<Link to="/orders/1042" />}`. */
  render?: ReactElement;
}

/**
 * The link in the title. It covers the whole card, so there is one target with
 * a short name, and other buttons in the card still work. The card draws its
 * focus ring, so the words get none of their own.
 */
function CardLink({ className, render, ...props }: CardLinkProps) {
  return element('a', render, {
    'data-slot': 'card-link',
    className: cn("outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']", className), // lint-ok: outline - the card rings all of itself
    ...props,
  });
}

/** Several cards cut from one block. They fill each row and wrap as space runs out. */
function CardGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-group"
      className={cn('flex w-full flex-wrap gap-(--cut,2px) overflow-clip rounded-xl *:grow *:basis-56', className)}
      {...props}
    />
  );
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardGroup, CardHeader, CardLink, CardTitle };
