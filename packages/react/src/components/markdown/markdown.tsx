'use client';

import type { Token, Tokens } from 'marked';
import { memo, useDeferredValue, useMemo, useState, type ComponentProps, type ComponentType, type ReactNode } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { CodeBlock, type CodeHighlighter } from '../code-block/code-block.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { complete, createBlockLexer, decode, originAllowed, safeUrl } from './parse.ts';

const defaultLabels = defineLabels({
  image: 'Image: {name}',
  done: 'Done',
  todo: 'To do',
  table: 'Table',
});

export type MarkdownLabels = typeof defaultLabels;

type Element<T extends keyof React.JSX.IntrinsicElements> = T | ComponentType<ComponentProps<T>>;

export interface MarkdownComponents {
  a?: Element<'a'>;
  img?: Element<'img'>;
  p?: Element<'p'>;
  h1?: Element<'h1'>;
  h2?: Element<'h2'>;
  h3?: Element<'h3'>;
  h4?: Element<'h4'>;
  h5?: Element<'h5'>;
  h6?: Element<'h6'>;
  ul?: Element<'ul'>;
  ol?: Element<'ol'>;
  li?: Element<'li'>;
  blockquote?: Element<'blockquote'>;
  table?: Element<'table'>;
  code?: Element<'code'>;
  hr?: Element<'hr'>;
  codeBlock?: ComponentType<{ code: string; language: string | undefined; streaming: boolean }>;
}

const headings = {
  1: 'mt-2 text-xl leading-7 font-semibold first:mt-0',
  2: 'mt-2 text-lg leading-7 font-semibold first:mt-0',
  3: 'mt-1 text-base font-semibold first:mt-0',
  4: 'font-semibold',
  5: 'font-semibold',
  6: 'font-semibold text-muted-foreground',
} as const;

interface Options {
  linkOrigins: readonly string[];
  imageOrigins: readonly string[];
  highlight: CodeHighlighter | undefined;
  components: MarkdownComponents;
  labels: MarkdownLabels;
  locale: string;
}

interface Context extends Options {
  /** The same object until a setting changes, to tell quickly whether one did. */
  options: Options;
  /** True inside the block that is being written, where new words fade in. */
  fresh: boolean;
  /** Changes when a reference link is defined, which can change finished text. */
  links: string;
  /** How many quotes and lists are around this one. */
  depth: number;
  /** True inside a link, where another one may not go. */
  linked?: boolean;
}

/** Deeper nesting than anyone writes is shown as it was typed, so it cannot break the page. */
const DEEPEST = 16;

/** Each word is its own element, so only the ones that just arrived fade. */
function words(text: string): ReactNode {
  return text.split(/(?<=\s)/).map((word, index) => (
    <span key={index} className="transition-opacity duration-200 starting:opacity-0">
      {word}
    </span>
  ));
}

function inline(tokens: readonly Token[] | undefined, context: Context): ReactNode {
  const { components, labels } = context;
  return tokens?.map((token, index) => {
    switch (token.type) {
      case 'text': {
        const { tokens: inner, text } = token as Tokens.Text;
        if (inner) return <span key={index}>{inline(inner, context)}</span>;
        const shown = decode(text);
        return context.fresh ? <span key={index}>{words(shown)}</span> : shown;
      }
      case 'escape':
        return (token as Tokens.Escape).text;
      case 'strong':
        return (
          <strong key={index} className="font-semibold">
            {inline(token.tokens, context)}
          </strong>
        );
      case 'em':
        return <em key={index}>{inline(token.tokens, context)}</em>;
      case 'del':
        return <del key={index}>{inline(token.tokens, context)}</del>;
      case 'br':
        return <br key={index} />;
      case 'codespan': {
        const Code = components.code ?? 'code';
        return (
          <Code key={index} dir="ltr" className="rounded-sm bg-block px-1 py-0.5 font-mono text-[0.875em] text-foreground">
            {(token as Tokens.Codespan).text}
          </Code>
        );
      }
      case 'link': {
        const link = token as Tokens.Link;
        const url = safeUrl(link.href, 'link');
        if (!url || !originAllowed(url.origin, context.linkOrigins)) return <span key={index}>{inline(link.tokens, context)}</span>;
        const content = inline(link.tokens, { ...context, linked: true });
        const A = components.a ?? 'a';
        return (
          <A
            key={index}
            href={url.href}
            title={link.title ? decode(link.title) : undefined}
            {...(url.origin ? { target: '_blank', rel: 'noopener noreferrer nofollow', referrerPolicy: 'no-referrer' } : null)}
            className="rounded-sm sn-focus font-medium text-primary-ink underline underline-offset-4"
          >
            {content}
          </A>
        );
      }
      case 'image': {
        const image = token as Tokens.Image;
        const url = safeUrl(image.href, 'image');
        const alt = decode(image.text);
        if (url && originAllowed(url.origin, context.imageOrigins)) {
          const Img = components.img ?? 'img';
          return <Img key={index} src={url.href} alt={alt} referrerPolicy="no-referrer" className="inline-block max-w-full rounded-lg" />;
        }
        // A picture from an unknown place would tell that place you read this.
        // It is a link instead, which is only followed if you choose to.
        // Inside a link the words are enough: the link around them is what it does.
        const link = context.linked ? undefined : safeUrl(image.href, 'link');
        const host = link?.origin ? new URL(link.href).host : '';
        const label = fillLabel(context.locale, labels.image, { name: [alt, host && `(${host})`].filter(Boolean).join(' ') });
        if (!link?.origin || !originAllowed(link.origin, context.linkOrigins)) return <span key={index}>{label}</span>;
        const A = components.a ?? 'a';
        return (
          <A
            key={index}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            referrerPolicy="no-referrer"
            className="rounded-sm sn-focus text-primary-ink underline underline-offset-4"
          >
            {label}
          </A>
        );
      }
      case 'checkbox':
        return null;
      case 'html': {
        // HTML is never turned into elements. A line break is honoured, a
        // comment is left out, and anything else is shown as it was written.
        const raw = (token as Tokens.Tag).raw;
        if (/^<br\s*\/?>/i.test(raw)) return <br key={index} />;
        return raw.startsWith('<!--') ? null : raw;
      }
      default:
        return decode(token.raw);
    }
  });
}

/** A task's box. It shows a state and cannot be pressed, so it is a picture. */
function Box({ done, labels }: { done: boolean; labels: MarkdownLabels }) {
  return (
    <span
      role="img"
      aria-label={done ? labels.done : labels.todo}
      className={cn(
        'me-2 inline-grid size-4 place-items-center rounded-[4px] border align-[-0.2em]',
        done ? 'border-transparent bg-primary text-primary-foreground' : 'border-input bg-card',
      )}
    >
      {done ? (
        <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7" />
        </svg>
      ) : null}
    </span>
  );
}

const sameContext = (a: Context, b: Context): boolean => a.options === b.options && a.fresh === b.fresh && a.links === b.links;

const align = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

interface RowProps {
  cells: Tokens.TableCell[];
  context: Context;
}

/** A long table that is still arriving draws only its new and changing rows. */
const Row = memo(
  function Row({ cells, context }: RowProps) {
    return (
      <tr className="border-t-2 border-background">
        {cells.map((cell, index) => (
          <td key={index} dir="auto" className={cn('px-3 py-2 align-top tabular-nums', align[cell.align ?? 'left'])}>
            {inline(cell.tokens, context)}
          </td>
        ))}
      </tr>
    );
  },
  (a, b) =>
    sameContext(a.context, b.context) &&
    a.cells.length === b.cells.length &&
    a.cells.every((cell, index) => cell.text === b.cells[index]?.text && cell.align === b.cells[index]?.align),
);

interface ItemProps {
  item: Tokens.ListItem;
  loose: boolean;
  context: Context;
}

const Entry = memo(
  function Entry({ item, loose, context }: ItemProps) {
    const Item = context.components.li ?? 'li';
    return (
      <Item dir="auto" className={cn(!item.task && 'ps-1', loose && '*:mb-2')}>
        {item.task ? <Box done={Boolean(item.checked)} labels={context.labels} /> : null}
        {item.tokens.filter((child) => child.type !== 'checkbox').map((child, at) => block(child, context, at))}
      </Item>
    );
  },
  (a, b) => a.item.raw === b.item.raw && a.loose === b.loose && sameContext(a.context, b.context),
);

function plain(raw: string, key: number | undefined): ReactNode {
  return (
    <p key={key} dir="auto" className="whitespace-pre-wrap">
      {raw.trim()}
    </p>
  );
}

function block(token: Token, context: Context, key?: number, streaming = false): ReactNode {
  const { components, labels } = context;
  switch (token.type) {
    case 'space':
    case 'def':
      return null;
    case 'paragraph': {
      const P = components.p ?? 'p';
      return (
        <P key={key} dir="auto">
          {inline(token.tokens, context)}
        </P>
      );
    }
    // The text of a list item that has no blank lines around it.
    case 'text':
      return (
        <span key={key} dir="auto">
          {inline((token as Tokens.Text).tokens ?? [token], context)}
        </span>
      );
    case 'heading': {
      const depth = (token as Tokens.Heading).depth as keyof typeof headings;
      const H = (components[`h${depth}`] ?? `h${depth}`) as 'h1';
      return (
        <H key={key} dir="auto" className={headings[depth]}>
          {inline(token.tokens, context)}
        </H>
      );
    }
    case 'code': {
      const { text, lang } = token as Tokens.Code;
      const language = lang?.match(/^\S+/)?.[0];
      if (components.codeBlock) {
        return <components.codeBlock key={key} code={text} language={language} streaming={streaming} />;
      }
      return <CodeBlock key={key} code={text} language={language} highlight={context.highlight} streaming={streaming} />;
    }
    case 'blockquote': {
      if (context.depth >= DEEPEST) return plain(token.raw, key);
      const inside = { ...context, depth: context.depth + 1 };
      const Quote = components.blockquote ?? 'blockquote';
      return (
        <Quote key={key} dir="auto" className="grid gap-2 border-s-2 border-input ps-3 text-muted-foreground">
          {(token as Tokens.Blockquote).tokens.map((child, index) => block(child, inside, index))}
        </Quote>
      );
    }
    case 'list': {
      if (context.depth >= DEEPEST) return plain(token.raw, key);
      const inside = { ...context, depth: context.depth + 1 };
      const list = token as Tokens.List;
      const tasks = list.items.every((item) => item.task);
      const List = (list.ordered ? (components.ol ?? 'ol') : (components.ul ?? 'ul')) as 'ol';
      return (
        <List
          key={key}
          dir="auto"
          start={list.ordered && list.start !== 1 && list.start !== '' ? list.start : undefined}
          className={cn('grid gap-1 marker:text-muted-foreground', tasks ? 'list-none ps-0' : list.ordered ? 'list-decimal ps-6' : 'list-disc ps-5')}
        >
          {list.items.map((item, index) => (
            <Entry key={index} item={item} loose={list.loose} context={inside} />
          ))}
        </List>
      );
    }
    case 'table': {
      const table = token as Tokens.Table;
      const Table = components.table ?? 'table';
      return (
        <div key={key} dir="auto" role="group" aria-label={labels.table} tabIndex={0} className="max-w-full sn-focus overflow-x-auto rounded-lg bg-card">
          <Table className="w-full border-collapse text-sm text-card-foreground">
            <thead className="text-muted-foreground">
              <tr>
                {table.header.map((cell, index) => (
                  <th key={index} dir="auto" className={cn('px-3 py-2 font-medium', align[cell.align ?? 'left'])}>
                    {inline(cell.tokens, context)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, at) => (
                <Row key={at} cells={row} context={context} />
              ))}
            </tbody>
          </Table>
        </div>
      );
    }
    case 'hr': {
      const Hr = components.hr ?? 'hr';
      return <Hr key={key} className="my-1 border-border" />;
    }
    case 'html':
      return token.raw.startsWith('<!--') ? null : plain(token.raw, key);
    case 'unreadable':
      return plain(token.raw, key);
    default:
      return (
        <p key={key} dir="auto">
          {decode(token.raw)}
        </p>
      );
  }
}

interface BlockProps {
  token: Token;
  links: string;
  writing: boolean;
  options: Options;
}

/** A finished block is drawn once and left alone, however long the reply gets. */
const Block = memo(
  function Block({ token, links, writing, options }: BlockProps) {
    // Splitting a very long block into words would cost more than the fade is worth.
    const context = { options, ...options, links, depth: 0, fresh: writing && token.raw.length < 6000 };
    return block(token, context, undefined, writing);
  },
  (a, b) => a.token.raw === b.token.raw && a.links === b.links && a.writing === b.writing && a.options === b.options,
);

export interface MarkdownProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The Markdown. */
  children: string;
  /**
   * Set it while the text is still arriving. Half written syntax is closed or
   * held back, and new words fade in.
   * @default false
   */
  streaming?: boolean;
  /**
   * Which sites links may go to. Every web address by default.
   * @default ['*']
   */
  linkOrigins?: readonly string[];
  /**
   * Which sites pictures may be loaded from. Pictures from anywhere else are
   * shown as links, because loading them would tell that site what was written.
   * @default []
   */
  imageOrigins?: readonly string[];
  /** Your highlighter for code. Keep the same function between renders. */
  highlight?: CodeHighlighter;
  /** Your own elements. Keep the same object between renders. */
  components?: MarkdownComponents;
  /** Replaces the built-in texts. */
  labels?: Partial<MarkdownLabels>;
}

const ANY = ['*'];
const NONE: string[] = [];
const PLAIN: MarkdownComponents = {};

/** Shows Markdown as real elements. It never uses HTML from the text. */
function Markdown({
  children,
  streaming = false,
  linkOrigins = ANY,
  imageOrigins = NONE,
  highlight,
  components = PLAIN,
  labels: own,
  className,
  ...props
}: MarkdownProps) {
  const labels = useLabels('markdown', defaultLabels, own);
  const locale = useLocale();
  const [lex] = useState(createBlockLexer);
  // A fast stream drops frames here and not in what the person is doing.
  const source = useDeferredValue(children);
  const { tokens, links } = useMemo(() => lex(streaming ? complete(source) : source), [lex, source, streaming]);
  const links_ = linkOrigins.join(' ');
  const images_ = imageOrigins.join(' ');
  // Arrays written in the JSX are new on every render, so their words decide.
  const options = useMemo<Options>(
    () => ({
      linkOrigins: links_.split(' '),
      imageOrigins: images_.split(' '),
      highlight,
      components,
      labels,
      locale,
    }),
    [links_, images_, highlight, components, labels, locale],
  );
  const last = tokens.findLastIndex((token) => token.type !== 'space');

  return (
    <div
      data-slot="markdown"
      data-streaming={streaming || undefined}
      className={cn('flex min-w-0 flex-col gap-3 leading-6 wrap-anywhere *:min-w-0', className)}
      {...props}
    >
      {tokens.map((token, index) => (
        <Block key={index} token={token} links={links} writing={streaming && index === last} options={options} />
      ))}
    </div>
  );
}

export { Markdown };
