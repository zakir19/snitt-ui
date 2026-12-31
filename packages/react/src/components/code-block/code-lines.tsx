import { memo } from 'react';
import { cn } from '../../lib/utils.ts';
import { LineMark } from './line-mark.tsx';
import type { CodeToken, LineOptions } from './tokens.ts';

/** Ink tokens, so every colour passes contrast in both modes. */
const colours: Record<NonNullable<CodeToken['kind']>, string> = {
  keyword: 'font-medium text-primary-ink',
  string: 'text-success-ink',
  number: 'text-warning-ink',
  constant: 'text-warning-ink',
  attribute: 'text-warning-ink',
  comment: 'text-muted-foreground',
  punctuation: 'text-muted-foreground',
  function: 'text-info-ink',
  type: 'text-info-ink',
  tag: 'text-destructive-ink',
};

interface LineProps {
  tokens: readonly CodeToken[];
  number: number | undefined;
  width: number;
  wrap: boolean;
  state: 'highlighted' | 'added' | 'removed' | undefined;
  diff: boolean;
}

const same = (a: LineProps, b: LineProps): boolean =>
  a.number === b.number &&
  a.width === b.width &&
  a.wrap === b.wrap &&
  a.state === b.state &&
  a.diff === b.diff &&
  a.tokens.length === b.tokens.length &&
  a.tokens.every((token, index) => token.text === b.tokens[index]?.text && token.kind === b.tokens[index]?.kind);

/** While code is streaming in, only the line being written is drawn again. */
const Line = memo(function Line({ tokens, number, width, wrap, state, diff }: LineProps) {
  return (
    <span
      data-slot="code-line"
      data-state={state}
      className={cn(
        'flex min-h-5 px-4',
        // On a tinted line the quiet colours would not have enough contrast.
        state === 'highlighted' &&
          'bg-accent forced-colors:outline forced-colors:outline-1 forced-colors:-outline-offset-1 **:data-quiet:text-accent-foreground',
        state === 'added' && 'bg-success-soft **:data-token:text-foreground',
        state === 'removed' && 'bg-destructive-soft **:data-token:text-foreground',
      )}
    >
      {number === undefined ? null : (
        <span
          aria-hidden="true"
          data-quiet=""
          className="me-4 shrink-0 text-end text-muted-foreground tabular-nums select-none"
          style={{ width: `${width}ch` }}
        >
          {number}
        </span>
      )}
      {diff ? (
        <span aria-hidden="true" className="w-4 shrink-0 select-none">
          {state === 'added' ? '+' : state === 'removed' ? '−' : ''}
        </span>
      ) : null}
      {state === 'added' || state === 'removed' ? <LineMark kind={state} /> : null}
      <span className={cn('min-w-0', wrap ? 'whitespace-pre-wrap wrap-anywhere' : 'whitespace-pre')}>
        {tokens.map((token, index) =>
          token.kind ? (
            <span
              key={index}
              data-token={token.kind}
              data-quiet={token.kind === 'comment' || token.kind === 'punctuation' ? '' : undefined}
              className={colours[token.kind]}
            >
              {token.text}
            </span>
          ) : (
            token.text
          ),
        )}
      </span>
    </span>
  );
}, same);

export function CodeLines({ lines, numbers, start, wrap, highlighted, added, removed }: LineOptions & { lines: readonly CodeToken[][] }) {
  const width = String(start + lines.length - 1).length;
  const diff = added.length > 0 || removed.length > 0;
  return (
    <code className={cn('grid font-mono', wrap ? 'w-full grid-cols-[minmax(0,1fr)]' : 'w-max min-w-full')}>
      {lines.map((tokens, index) => (
        <Line
          key={index}
          tokens={tokens}
          number={numbers ? start + index : undefined}
          width={width}
          wrap={wrap}
          diff={diff}
          state={
            added.includes(index + 1)
              ? 'added'
              : removed.includes(index + 1)
                ? 'removed'
                : highlighted.includes(index + 1)
                  ? 'highlighted'
                  : undefined
          }
        />
      ))}
    </code>
  );
}
