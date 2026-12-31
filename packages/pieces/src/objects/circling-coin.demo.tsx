import type { PieceMeta } from '../kit/meta.ts';
import { CirclingCoin } from './circling-coin.tsx';

export const meta: PieceMeta = {
  title: 'Circling coin',
  summary: 'Drag one coin around the rim of another. It rolls without slipping, so its face turns twice before it gets home.',
  play: 'drag',
  mood: 'quiet',
  film: ['move:0.5,0.18', 'pull:80,90', 'wait:200', 'up', 'press:End'],
  tags: ['coin', 'paradox', 'rotation', 'drag', 'toy'],
  controls: { face: { type: 'text', value: '1 kr' } },
  height: 380,
};

export default function Demo({ face = '1 kr' }: { face?: string }) {
  return <CirclingCoin face={face} />;
}
