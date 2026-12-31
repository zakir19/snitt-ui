import { useRef } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { BlownFuse } from './blown-fuse.tsx';

export const meta: PieceMeta = {
  title: 'Blown fuse',
  summary: 'A failed request makes the wire in a glass fuse glow, part in the middle and smoke the glass, and retry pushes in a fresh one.',
  play: 'click',
  mood: 'loud',
  tags: ['error', 'retry', 'request', 'fuse', 'failure'],
  controls: { wait: { type: 'range', min: 300, max: 3000, step: 100, value: 700 } },
  height: 320,
};

export default function Demo({ wait = 700 }: { wait?: number }) {
  const tries = useRef(0);
  // The first try fails and the next one works, over and over.
  const request = (): Promise<void> => new Promise((resolve, reject) => setTimeout(() => (tries.current++ % 2 ? resolve() : reject(new Error('timeout'))), wait));
  return <BlownFuse request={request} wait={wait} />;
}
