import { CodeBlock, type CodeToken } from '@snitt-ui/react/code-block';

// What Shiki returns with createCssVariablesTheme(): one list per line, each
// piece with the colour variable of its kind. Run it on the server.
const shiki = [
  [
    { content: '// Free delivery', color: 'var(--shiki-token-comment)' },
  ],
  [
    { content: 'const', color: 'var(--shiki-token-keyword)' },
    { content: ' total ' },
    { content: '=', color: 'var(--shiki-token-keyword)' },
    { content: ' ' },
    { content: 'sum', color: 'var(--shiki-token-function)' },
    { content: '(cart);', color: 'var(--shiki-token-punctuation)' },
  ],
  [
    { content: 'const', color: 'var(--shiki-token-keyword)' },
    { content: ' label ' },
    { content: '=', color: 'var(--shiki-token-keyword)' },
    { content: ' total ' },
    { content: '>', color: 'var(--shiki-token-keyword)' },
    { content: ' ' },
    { content: '499', color: 'var(--shiki-token-constant)' },
    { content: ' ? ' },
    { content: "'Free'", color: 'var(--shiki-token-string)' },
    { content: ' : ' },
    { content: "'49 kr'", color: 'var(--shiki-token-string)' },
    { content: ';', color: 'var(--shiki-token-punctuation)' },
  ],
];

const kinds: Record<string, CodeToken['kind']> = {
  keyword: 'keyword',
  string: 'string',
  'string-expression': 'string',
  constant: 'constant',
  comment: 'comment',
  function: 'function',
  punctuation: 'punctuation',
};

const lines: CodeToken[][] = shiki.map((line) =>
  line.map(({ content, color }) => ({ text: content, kind: kinds[color?.replace(/^var\(--shiki-token-(.*)\)$/, '$1') ?? ''] })),
);

export default function CodeBlockHighlighted() {
  return <CodeBlock lines={lines} language="ts" />;
}
