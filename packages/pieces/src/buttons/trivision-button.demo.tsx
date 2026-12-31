import type { PieceMeta } from '../kit/meta.ts';
import { TrivisionButton } from './trivision-button.tsx';

export const meta: PieceMeta = {
  title: 'Trivision button',
  summary: 'Press it and a row of three sided slats turns one after another, like an old billboard, until the new message stands where the old words were.',
  play: 'click',
  mood: 'loud',
  tags: ['button', 'billboard', 'reveal', '3d', 'offer'],
  controls: { label: { type: 'text', value: 'Show my code' }, message: { type: 'text', value: 'SNOW15' } },
  height: 220,
};

export default function Demo({ label = 'Show my code', message = 'SNOW15' }: { label?: string; message?: string }) {
  return (
    <TrivisionButton key={label + message} message={message}>
      {label}
    </TrivisionButton>
  );
}
