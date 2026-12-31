import { isValidElement, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { CodeBlock } from '@snitt-ui/react/code-block';
import { Markdown, type MarkdownComponents } from '@snitt-ui/react/markdown';
import type { Code } from '../lib/data.server.ts';

/** The part of an address that points at a heading. */
export const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[`’“”?.]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : '';
}

/** A guide from `docs/guides`, shown with our own Markdown component. The code was highlighted at build time. */
export function GuideBody({ body, code }: { body: string; code: Code[] }) {
  const components = useMemo((): MarkdownComponents => {
    const linesOf = new Map(code.map((block) => [block.code, block.lines]));
    return {
      // The component sizes headings for a chat. A guide is a page.
      h3: (props) => <h3 {...props} className="mt-5 text-lg font-semibold" />,
      h2: ({ children, ...props }) => (
        <h2 {...props} id={slug(textOf(children))} className="mt-10 scroll-mt-24 text-2xl font-semibold tracking-tight first:mt-0">
          {children}
        </h2>
      ),
      a: ({ href = '', children, ...props }) =>
        href.startsWith('/') && !/\.\w+$/.test(href) ? (
          <Link to={href} className={props.className}>
            {children}
          </Link>
        ) : (
          <a href={href} {...props}>
            {children}
          </a>
        ),
      codeBlock: ({ code: text, language }) => <CodeBlock code={text} lines={linesOf.get(text.trimEnd())} filename={language === 'text' ? undefined : language} />,
    };
  }, [code]);
  return (
    // The names in the first column of a table stay whole. The table scrolls when that makes it too wide.
    <Markdown components={components} className="[&_td:first-child_code]:whitespace-nowrap [&_th]:whitespace-nowrap">
      {body}
    </Markdown>
  );
}
