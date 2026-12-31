import type { PieceMeta } from '../kit/meta.ts';
import { ButtonholeButton } from './buttonhole-button.tsx';

export const meta: PieceMeta = {
  title: 'Buttonhole button',
  summary: 'A sewn button rolls across, turns edge on and slips through the buttonhole, where it stays fastened until you press again.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'toggle', 'sewing', 'follow', 'physical'],
  controls: { label: { type: 'text', value: 'Tell me when it is back' } },
  height: 200,
};

export default function Demo({ label = 'Tell me when it is back' }: { label?: string }) {
  return <ButtonholeButton>{label}</ButtonholeButton>;
}
