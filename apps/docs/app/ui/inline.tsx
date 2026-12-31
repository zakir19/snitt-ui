import { Fragment } from 'react';

/** Plain text from the docs data, where only `code` is marked. */
export function Inline({ children }: { children: string }) {
  return children.split('`').map((piece, index) =>
    index % 2 ? (
      <code key={index} className="rounded-sm bg-secondary px-1 py-0.5 font-mono text-[0.9em] text-secondary-foreground">
        {piece}
      </code>
    ) : (
      <Fragment key={index}>{piece}</Fragment>
    ),
  );
}
