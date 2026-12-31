import { cva } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';
import { ExpandableTextBody } from './expandable-text.tsx';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingSize = 'display' | '2xl' | 'xl' | 'lg' | 'default' | 'sm';
export type TextSize = 'xs' | 'sm' | 'default' | 'lg';
export type TextTone = 'default' | 'muted' | 'success' | 'warning' | 'info' | 'destructive';
export type TextWeight = 'normal' | 'medium' | 'semibold';

const headingVariants = cva('min-w-0 text-balance text-foreground wrap-break-word', {
  variants: {
    size: {
      display: 'text-4xl leading-[1.05] font-semibold tracking-tighter sm:text-5xl',
      '2xl': 'text-3xl leading-9 font-semibold tracking-tight',
      xl: 'text-2xl leading-8 font-semibold tracking-tight',
      lg: 'text-xl leading-7 font-semibold tracking-tight',
      default: 'text-base leading-6 font-semibold',
      sm: 'text-sm leading-5 font-semibold',
    } satisfies Record<HeadingSize, string>,
  },
});

const textVariants = cva('min-w-0 wrap-break-word', {
  variants: {
    size: {
      xs: 'text-xs leading-4',
      sm: 'text-sm leading-5',
      default: 'text-base leading-7',
      lg: 'text-lg leading-8',
    } satisfies Record<TextSize, string>,
    tone: {
      default: 'text-foreground',
      muted: 'text-muted-foreground',
      success: 'text-success-ink',
      warning: 'text-warning-ink',
      info: 'text-info-ink',
      destructive: 'text-destructive-ink',
    } satisfies Record<TextTone, string>,
    weight: {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
    } satisfies Record<TextWeight, string>,
  },
  defaultVariants: { size: 'default', tone: 'default' },
});

const sizeOfLevel: Record<HeadingLevel, HeadingSize> = { 1: '2xl', 2: 'xl', 3: 'lg', 4: 'default', 5: 'sm', 6: 'sm' };

export interface HeadingProps extends ComponentProps<'h2'> {
  /**
   * The place in the outline of the page, `h1` to `h6`. Pick it for structure
   * and never for looks.
   * @default 2
   */
  level?: HeadingLevel;
  /** How big it looks. It follows the level unless you set it. */
  size?: HeadingSize;
}

/** A title. Its meaning (`level`) and its looks (`size`) are chosen apart. */
function Heading({ level = 2, size, className, ...props }: HeadingProps) {
  const Tag = `h${level}` as const;
  return <Tag data-slot="heading" className={cn(headingVariants({ size: size ?? sizeOfLevel[level] }), className)} {...props} />;
}

export interface TextProps extends ComponentProps<'p'> {
  /**
   * The element to render.
   * @default 'p'
   */
  as?: 'p' | 'span' | 'div';
  /**
   * `lg` works as a lead paragraph under a title.
   * @default 'default'
   */
  size?: TextSize;
  /**
   * `muted` for supporting text. The others say what the text is about.
   * @default 'default'
   */
  tone?: TextTone;
  /** How heavy the letters are. */
  weight?: TextWeight;
  /**
   * Cuts off after this many lines, with an ellipsis. Use it for previews where
   * something else leads to the full text. Otherwise use `ExpandableText`.
   */
  lines?: number;
}

/** A paragraph or a run of text in the type scale. */
function Text({ as: Tag = 'p', size, tone, weight, lines, className, style, ...props }: TextProps) {
  return (
    <Tag
      data-slot="text"
      className={cn(textVariants({ size, tone, weight }), 'text-pretty', lines && 'line-clamp-(--lines)', className)}
      style={lines ? { ['--lines' as string]: lines, ...style } : style}
      {...props}
    />
  );
}

export interface ExpandableTextProps extends ComponentProps<'div'> {
  /**
   * How many lines show while it is closed.
   * @default 3
   */
  lines?: number;
  /**
   * Size of the text.
   * @default 'default'
   */
  size?: TextSize;
  /**
   * Colour of the text.
   * @default 'default'
   */
  tone?: TextTone;
  /**
   * Whether it starts open.
   * @default false
   */
  defaultOpen?: boolean;
  /** Set it to control the state yourself. */
  open?: boolean;
  /** Called when the button is pressed. */
  onOpenChange?: (open: boolean) => void;
  /** Replaces the words on the button. */
  labels?: { more?: string; less?: string };
}

/**
 * Long text, cut after a few lines with a button for the rest. The button only
 * shows when something is actually hidden.
 */
function ExpandableText({
  lines = 3,
  size,
  tone,
  defaultOpen = false,
  open,
  onOpenChange,
  labels,
  ...props
}: ExpandableTextProps) {
  return (
    <ExpandableTextBody
      lines={lines}
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      labels={labels}
      textClassName={cn(textVariants({ size, tone }), 'text-pretty')}
      {...props}
    />
  );
}

export interface BlockquoteProps extends Omit<ComponentProps<'figure'>, 'cite'> {
  /** Who said it. It is cut off under the quote. */
  author?: ReactNode;
  /** The address of the source. */
  cite?: string;
}

/** Someone else’s words, with their name cut off underneath. */
function Blockquote({ author, cite, className, children, ...props }: BlockquoteProps) {
  return (
    <figure data-slot="blockquote" className={cn('sn-cut-y m-0 min-w-0', className)} {...props}>
      <blockquote
        cite={cite}
        className="m-0 rounded-xl border border-transparent bg-card px-5 py-4 text-lg leading-8 text-pretty text-card-foreground"
      >
        {children}
      </blockquote>
      {author ? (
        <figcaption className="rounded-xl border border-transparent bg-card px-5 py-2.5 text-sm leading-5 text-muted-foreground">
          {author}
        </figcaption>
      ) : null}
    </figure>
  );
}

export interface ListProps extends Omit<ComponentProps<'ul'>, 'type'> {
  /**
   * A numbered list, for steps and rankings.
   * @default false
   */
  ordered?: boolean;
  /**
   * `plain` drops the bullets, for lists of links or names.
   * @default 'marked'
   */
  variant?: 'marked' | 'plain';
}

/** A bulleted or numbered list. Put `ListItem`s inside. */
function List({ ordered = false, variant = 'marked', className, ...props }: ListProps) {
  const Tag = (ordered ? 'ol' : 'ul') as 'ul';
  return (
    <Tag
      data-slot="list"
      // Safari forgets that an unmarked list is a list.
      role={variant === 'plain' ? 'list' : undefined}
      className={cn(
        'grid gap-1.5 text-base leading-7 text-pretty marker:text-muted-foreground',
        variant === 'plain' ? 'list-none' : cn('ps-5', ordered ? 'list-decimal' : 'list-[square]'),
        className,
      )}
      {...props}
    />
  );
}

/** One entry of a `List`. A `List` inside it is indented under its text. */
function ListItem({ className, ...props }: ComponentProps<'li'>) {
  return <li data-slot="list-item" className={cn('min-w-0 ps-1 wrap-break-word [&>ul]:mt-1.5 [&>ol]:mt-1.5', className)} {...props} />;
}

/** A name from code inside a sentence, such as a setting or a file. */
function InlineCode({ className, ...props }: ComponentProps<'code'>) {
  return (
    <code
      data-slot="inline-code"
      dir="ltr"
      className={cn('rounded-sm border border-transparent bg-block box-decoration-clone px-1 py-px font-mono text-[0.875em] text-foreground wrap-break-word', className)}
      {...props}
    />
  );
}

export { Blockquote, ExpandableText, Heading, headingVariants, InlineCode, List, ListItem, Text, textVariants };
