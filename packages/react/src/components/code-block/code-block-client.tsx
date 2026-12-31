'use client';

import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { fillLabel } from '../../lib/labels.ts';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { CodeLines } from './code-lines.tsx';
import { defaultLabels, type CodeBlockLabels } from './line-mark.tsx';
import { lineText, type CodeToken, type LineOptions } from './tokens.ts';

export interface CodeViewportProps {
  /** The file name or language, for the accessible name. */
  name: string | undefined;
  total: number;
  maxLines: number | undefined;
  labels: Partial<CodeBlockLabels> | undefined;
  /** True when the copy button lies over the first line. */
  floating: boolean;
  children: ReactNode;
}

/** The part that scrolls, with the button that unrolls a long file. */
export function CodeViewport({ name, total, maxLines, labels: own, floating, children }: CodeViewportProps) {
  const labels = useLabels('code-block', defaultLabels, own);
  const locale = useLocale();
  const id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLPreElement>(null);
  const unrolling = useRef<Animation>(undefined);
  const folds = maxLines !== undefined && total > maxLines;
  const size = fillLabel(locale, labels.lines, { count: total });

  const toggle = (event: MouseEvent<HTMLElement>): void => {
    const pre = box.current;
    if (!pre) return;
    // Read before stopping, so changing your mind halfway starts from where the edge is.
    const from = pre.offsetHeight;
    unrolling.current?.cancel();
    // Closing a long file from its end would otherwise leave you far below it.
    const figure = event.currentTarget.closest('figure');
    if (open && figure && figure.getBoundingClientRect().top < 0) {
      figure.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    }
    flushSync(() => setOpen(!open));
    if (prefersReducedMotion()) return;
    // The limit is lifted while it moves, so lines are covered by the edge and do not vanish ahead of it.
    unrolling.current = motion(
      pre,
      { height: [`${from}px`, `${pre.offsetHeight}px`], maxHeight: ['none', 'none'], overflowY: ['hidden', 'hidden'] },
      // Folding away is quicker than unrolling.
      { spring: open ? 'move' : 'settle' },
    );
  };

  const pre = (
    <pre
      ref={box}
      id={id}
      dir="ltr"
      role="group"
      aria-label={[labels.code, name, size].filter(Boolean).join(', ')}
      tabIndex={0}
      data-slot="code-block-pre"
      // Room after the longest line, so the button never has to cover its end.
      className={cn('m-0 sn-focus-inset overflow-x-auto py-3 text-[0.8125rem] leading-5', floating && '**:data-[slot=code-line]:pe-12')}
      style={folds && !open ? { maxHeight: `calc(${maxLines * 1.25}rem + 0.75rem)`, overflowY: 'hidden' } : undefined}
    >
      {children}
    </pre>
  );

  if (!folds) return pre;
  return (
    <>
      {pre}
      <div aria-hidden="true" className="sn-slice" />
      <Button
        data-slot="code-block-fold"
        variant="ghost"
        size="sm"
        aria-expanded={open}
        aria-controls={id}
        className="w-full rounded-none text-muted-foreground"
        onClick={toggle}
      >
        <AnimatedIcon name="chevron" active={open} />
        {open ? labels.less : fillLabel(locale, labels.all, { count: total })}
      </Button>
    </>
  );
}

/** Lines from a highlighter that takes its time. Plain text holds their place. */
export function AsyncLines({
  promise,
  plain,
  ...options
}: LineOptions & { promise: Promise<CodeToken[][]>; plain: CodeToken[][] }) {
  const [ready, setReady] = useState<CodeToken[][]>();
  const asked = useRef(0);
  const shown = useRef(0);

  // While code streams, a newer version is asked for before the last answer is
  // in. Late answers still count, as long as nothing newer has arrived: each
  // line is checked against the code below.
  useEffect(() => {
    const turn = ++asked.current;
    promise.then(
      (lines) => {
        if (turn < shown.current) return;
        shown.current = turn;
        setReady(lines);
      },
      // A highlighter that fails leaves readable, plain code.
      () => undefined,
    );
  }, [promise]);

  // While code streams, colours of an older version are kept line by line.
  const lines = plain.map((line, index) => {
    const coloured = ready?.[index];
    return coloured && lineText(coloured) === lineText(line) ? coloured : line;
  });
  return <CodeLines lines={lines} {...options} />;
}
