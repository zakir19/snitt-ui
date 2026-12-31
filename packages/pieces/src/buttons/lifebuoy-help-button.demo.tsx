import type { PieceMeta } from '../kit/meta.ts';
import { LifebuoyHelpButton } from './lifebuoy-help-button.tsx';

export const meta: PieceMeta = {
  title: 'Lifebuoy help button',
  summary: 'Point at it and a ring buoy is thrown out on its line, lands with a splash and bobs, and leaving hauls it back in short tugs.',
  play: 'hover',
  mood: 'loud',
  tags: ['button', 'help', 'support', 'hover', 'sea'],
  controls: { label: { type: 'text', value: 'Get help' } },
  height: 240,
};

export default function Demo({ label = 'Get help' }: { label?: string }) {
  return <LifebuoyHelpButton>{label}</LifebuoyHelpButton>;
}
