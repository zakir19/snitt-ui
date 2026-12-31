import type { ReactNode } from 'react';

/** Flat drawings that stand in for your own product photos. */
export type ArtName = 'baseLayer' | 'socks' | 'beanie' | 'gloves' | 'bottle';

const body = 'fill-muted-foreground';
const trim = 'fill-foreground';
const stitch = 'fill-none stroke-card [stroke-width:1.5] [stroke-linecap:round]';

const ART: Record<ArtName, ReactNode> = {
  baseLayer: (
    <>
      <path className={body} d="M24 12 14 16 6 44l8 3 6-17v26h24V30l6 17 8-3-8-28-10-4c-2 5-14 5-16 0Z" />
      <path className={trim} d="M24 12c2 5 14 5 16 0l-3-1c-2 3-8 3-10 0ZM20 52h24v4H20ZM6 44l8 3 1-3.5-8-3ZM58 44l-8 3-1-3.5 8-3Z" />
    </>
  ),
  socks: (
    <>
      <path className={body} d="M16 10h14v27L18 50c-3 4-9 4-11 0s0-7 3-9l6-6Z" />
      <path className={body} d="M38 10h14v27L40 50c-3 4-9 4-11 0s0-7 3-9l6-6Z" />
      <path className={trim} d="M16 10h14v7H16ZM38 10h14v7H38ZM7 50c2 4 8 4 11 0l-6-7c-4 2-6 4-5 7ZM29 50c2 4 8 4 11 0l-6-7c-4 2-6 4-5 7Z" />
    </>
  ),
  beanie: (
    <>
      <circle className={trim} cx="32" cy="14" r="6" />
      <path className={body} d="M13 44c0-18 8-27 19-27s19 9 19 27Z" />
      <path className={trim} d="M11 42h42v12H11Z" />
      <path className={stitch} d="M19 45v6M27 45v6M37 45v6M45 45v6" />
    </>
  ),
  gloves: (
    <>
      <path className={body} d="M20 48V26l-6 6c-4 2-8-2-6-6l12-14c2-3 5-4 9-4h9c6 0 10 4 10 10v30Z" />
      <path className={trim} d="M19 46h30v11H19Z" />
      <path className={stitch} d="M30 10v16M38 9v17" />
    </>
  ),
  bottle: (
    <>
      <path className={trim} d="M25 6h14v9H25Z" />
      <path className={body} d="M25 17h14c5 3 7 6 7 11v27a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V28c0-5 2-8 7-11Z" />
      <path className={stitch} d="M24 30v20" />
    </>
  ),
};

export function ProductArt({ name, className = 'size-18' }: { name: ArtName; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-lg bg-muted ${className}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true" className="size-4/5">
        {ART[name]}
      </svg>
    </span>
  );
}
