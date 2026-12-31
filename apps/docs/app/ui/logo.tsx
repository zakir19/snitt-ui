import type { ComponentProps } from 'react';

/** One block, cut once. The smaller piece has come loose. */
export function LogoMark(props: ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M7 2h6.5a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z" />
      <rect x="16.5" y="2" width="5.5" height="20" rx="2.75" className="origin-center transition-[translate] duration-0 [transition:translate_var(--spring-loose)] group-hover/brand:translate-x-px" />
    </svg>
  );
}
