import type { ReactNode } from 'react';

/** The words above a section: what it says, and below it what it means. */
export function Head({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  return (
    <div className="hm-words">
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
