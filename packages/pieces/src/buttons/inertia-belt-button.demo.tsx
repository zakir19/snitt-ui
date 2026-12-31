import type { PieceMeta } from '../kit/meta.ts';
import { InertiaBeltButton } from './inertia-belt-button.tsx';

export const meta: PieceMeta = {
  title: 'Inertia belt button',
  summary: 'You draw a seat belt strap across to confirm, and a yank locks it short with a jerk while a steady pull reaches the buckle.',
  play: 'drag',
  mood: 'quiet',
  tags: ['button', 'confirm', 'drag', 'slide', 'car'],
  controls: { label: { type: 'text', value: 'Cancel order 2041' } },
  height: 220,
};

export default function Demo({ label = 'Cancel order 2041' }: { label?: string }) {
  return <InertiaBeltButton key={label}>{label}</InertiaBeltButton>;
}
