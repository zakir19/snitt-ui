import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { NailRow, type NailState } from './nail-row.tsx';

export const meta: PieceMeta = {
  title: 'Nail row',
  summary: 'Every task is a nail that stands proud. A hammer moves down the row and drives each one flush as its task is done, and leaves a failed one bent.',
  play: 'load',
  mood: 'quiet',
  tags: ['progress', 'steps', 'tasks', 'upload', 'loading'],
  controls: { fails: { type: 'switch', value: false, label: 'One goes wrong' } },
  height: 220,
};

const NAMES = ['Pack the coat', 'Print the label', 'Book the courier', 'Tell the customer'];

export default function Demo({ fails = false }: { fails?: boolean }) {
  const [over, setOver] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setOver((old) => (old > NAMES.length + 1 ? 0 : old + 1)), over ? 900 : 500);
    return () => clearTimeout(timer);
  }, [over]);
  return <NailRow tasks={NAMES.map((name, index) => ({ name, state: (index >= over ? 'open' : fails && index === 2 ? 'failed' : 'done') as NailState }))} />;
}
