import type { PieceMeta } from '../kit/meta.ts';
import { ZipButton } from './zip-button.tsx';

export const meta: PieceMeta = {
  title: 'Zip button',
  summary: 'An open zip runs along the lower edge, and its slider closes it from one end to the other when you point at the button.',
  play: 'hover',
  mood: 'quiet',
  tags: ['button', 'hover', 'zip', 'textile', 'physical'],
  controls: { label: { type: 'text', value: 'Pack the order' } },
  height: 200,
};

export default function Demo({ label = 'Pack the order' }: { label?: string }) {
  return <ZipButton>{label}</ZipButton>;
}
