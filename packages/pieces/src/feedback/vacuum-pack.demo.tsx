import type { PieceMeta } from '../kit/meta.ts';
import { VacuumPack } from './vacuum-pack.tsx';

export const meta: PieceMeta = {
  title: 'Vacuum pack',
  summary: 'Save a card and a loose film is sucked tight over it, creasing round every line, then clears until only a sealed edge is left.',
  play: 'click',
  mood: 'loud',
  tags: ['save', 'success', 'card', 'form', 'seal'],
  controls: { action: { type: 'text', value: 'Save address' } },
  height: 320,
};

export default function Demo({ action = 'Save address' }: { action?: string }) {
  return <VacuumPack key={action} heading="Delivery address" lines={['Jonas Ek', 'Storgatan 14, third floor', '903 26 Umeå, Sweden', 'jonas.ek@post.example']} action={action} />;
}
