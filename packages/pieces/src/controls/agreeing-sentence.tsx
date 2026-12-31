'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-agreeing-sentence';

const css = `
${me}{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.1em .28em;font-size:clamp(30px,10vw,40px);font-weight:650;letter-spacing:-.02em;line-height:1.35}
${me}-group{display:inline-flex;align-items:center;white-space:nowrap}
${me}-word{display:inline-block}
${me}-s{display:inline-block;color:var(--sp-tone-ink);transform-origin:50% 70%}
${me}-count{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:1.85em;min-height:44px;padding-inline:.25em .15em;border:1.5px solid var(--sp-edge);border-radius:12px;background:var(--sp-card);font-weight:700;font-variant-numeric:tabular-nums;line-height:1.15;transition:scale var(--sp-press)}
${me}-count:active{scale:.93}
${me}-number{display:inline-block;min-width:.65em;text-align:center}
${me}-count svg{color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){${me}-count{transition:none}}
@media (forced-colors:active){${me}-s{color:Highlight}}
`;

export interface AgreeingSentenceProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  /** The thing counted, in the singular. It takes a plural “s”. */
  noun?: string;
  /** What several of them do. One of them takes the “s”. */
  verb?: string;
  /** The rest of the sentence. */
  rest?: string;
  /** The numbers to step through, the first one shown at the start. */
  counts?: readonly number[];
  /** Called with the new number. */
  onValueChange?: (count: number) => void;
  /** Name of the number button. `{count}` is the number. */
  label?: string;
}

/**
 * An order sentence you can change. There is only one “s”: it leaves the verb
 * and flies over to the noun when there is more than one, and back again.
 */
export function AgreeingSentence({ noun = 'jacket', verb = 'ship', rest = 'on Friday.', counts = [1, 2, 3], onValueChange, label = 'Number, now {count}', className, ...props }: AgreeingSentenceProps) {
  const [at, setAt] = useState(0);
  const count = counts[at] ?? 1;
  const plural = count !== 1;
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, DOMRect>>(null);

  const measure = (): Map<string, DOMRect> =>
    new Map(Array.from(root.current?.querySelectorAll<HTMLElement>('[data-part]') ?? [], (element) => [element.dataset.part ?? '', element.getBoundingClientRect()]));

  const step = (by: number): void => {
    const next = (at + by + counts.length) % counts.length;
    before.current = measure();
    setAt(next);
    onValueChange?.(counts[next] ?? 1);
  };

  useLayoutEffect(() => {
    const old = before.current;
    if (!old || !root.current) return;
    before.current = null;
    for (const element of root.current.querySelectorAll<HTMLElement>('[data-part]')) {
      element.getAnimations().forEach((animation) => animation.cancel());
      const from = old.get(element.dataset.part ?? '');
      if (!from) continue;
      const to = element.getBoundingClientRect();
      const [x, y] = [from.left - to.left, from.top - to.top];
      if (element.dataset.part === 's') {
        // It hops: up and over the words between, turning, and lands a little squashed.
        if (!x && !y) continue;
        const lift = Math.min(y, 0) - to.height * 0.85;
        animate(element, { translate: [`${x}px ${y}px`, `${x * 0.55}px ${lift}px`, '0px 0px', '0px 0px', '0px 0px'], rotate: ['0deg', `${x > 0 ? -16 : 16}deg`, '0deg', '0deg', '0deg'], scale: ['1', '1.45', '1.2 0.72', '0.92 1.1', '1'], offset: [0, 0.36, 0.72, 0.86, 1] }, { duration: 520, easing: 'cubic-bezier(.45,0,.4,1)' });
      } else if (x || y) animate(element, { translate: [`${x}px ${y}px`, '0px 0px'] }, { spring: 'move', delay: 60, fill: 'backwards' });
    }
    animate(root.current.querySelector(`${me}-number`), { translate: ['0 45%', '0 0'], opacity: [0, 1] }, { spring: 'pop' });
  }, [at]);

  const keys = (event: KeyboardEvent): void => {
    const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    step(by);
  };

  const letter = (
    <span key="s" data-part="s" className="sp-agreeing-sentence-s">
      s
    </span>
  );
  const sentence = `${count} ${noun}${plural ? 's' : ''} ${verb}${plural ? '' : 's'} ${rest}`;

  return (
    <>
      <Style name="agreeing-sentence">{css}</Style>
      <div dir="auto" {...props} ref={root} className={classes('sp sp-agreeing-sentence', className)}>
        <button type="button" data-part="count" className="sp-agreeing-sentence-count" aria-label={label.replace('{count}', String(count))} onClick={() => step(1)} onKeyDown={keys}>
          <span className="sp-agreeing-sentence-number">{count}</span>
          <svg viewBox="0 0 10 18" width="10" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 6l3-3.500 3 3.500M2 12l3 3.500 3-3.500" />
          </svg>
        </button>
        <span className="sp-agreeing-sentence-group" aria-hidden="true">
          <span data-part="noun" className="sp-agreeing-sentence-word">
            {noun}
          </span>
          {plural && letter}
        </span>
        <span className="sp-agreeing-sentence-group" aria-hidden="true">
          <span data-part="verb" className="sp-agreeing-sentence-word">
            {verb}
          </span>
          {!plural && letter}
        </span>
        <span data-part="rest" className="sp-agreeing-sentence-word" aria-hidden="true">
          {rest}
        </span>
        <span className="sp-sr" role="status">
          {sentence}
        </span>
      </div>
    </>
  );
}
