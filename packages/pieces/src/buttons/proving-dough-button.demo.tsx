import type { PieceMeta } from '../kit/meta.ts';
import { ProvingDoughButton } from './proving-dough-button.tsx';

export const meta: PieceMeta = {
  title: 'Proving dough button',
  summary: 'A press leaves a soft dimple where your finger landed, and it takes a couple of seconds to rise back.',
  play: 'press',
  mood: 'quiet',
  tags: ['button', 'press', 'dough', 'soft', 'bread'],
  controls: { label: { type: 'text', value: 'Add to basket' } },
  height: 200,
};

export default function Demo({ label = 'Add to basket' }: { label?: string }) {
  return <ProvingDoughButton>{label}</ProvingDoughButton>;
}
