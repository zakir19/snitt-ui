'use client';

import { defineLabels } from '../../lib/labels.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export const defaultLabels = defineLabels({
  code: 'Code',
  lines: { one: '{count} line', other: '{count} lines' },
  all: { one: 'Show all {count} line', other: 'Show all {count} lines' },
  less: 'Show less',
  added: 'Added:',
  removed: 'Removed:',
});

export type CodeBlockLabels = typeof defaultLabels;

/** Says to a screen reader what the colour of a line says to everyone else. */
export function LineMark({ kind }: { kind: 'added' | 'removed' }) {
  const labels = useLabels('code-block', defaultLabels);
  return <span className="sr-only select-none">{labels[kind]}</span>;
}
