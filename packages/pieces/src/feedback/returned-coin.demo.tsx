import type { PieceMeta } from '../kit/meta.ts';
import { ReturnedCoin } from './returned-coin.tsx';

export const meta: PieceMeta = {
  title: 'Returned coin',
  summary: 'A rejected code turns into a coin that rattles down a chute into the return cup, where a tap brings it back to edit.',
  play: 'type',
  mood: 'quiet',
  tags: ['input', 'error', 'code', 'coin', 'validation'],
  controls: { label: { type: 'text', value: 'Gift card code' } },
  height: 380,
};

export default function Demo({ label = 'Gift card code' }: { label?: string }) {
  return <ReturnedCoin label={label} accept={(code) => code === 'SNOW250'} />;
}
