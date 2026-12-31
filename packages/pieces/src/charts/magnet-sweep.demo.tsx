import type { PieceMeta } from '../kit/meta.ts';
import { MagnetSweep } from './magnet-sweep.tsx';

export const meta: PieceMeta = {
  title: 'Magnet sweep',
  summary: 'Lower a magnet bar over daily values and every day it reaches jumps up to hang on it in date order, leaving a thread behind.',
  play: 'pointer',
  mood: 'loud',
  tags: ['chart', 'threshold', 'count', 'daily', 'magnet'],
  height: 410,
};

const returns = [21, 34, 18, 26, 47, 29, 15, 24, 52, 31, 22, 38, 19, 27, 44, 25, 33, 58, 23, 30, 17].map((value, i) => ({ name: `${i + 1} Jan`, value }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <MagnetSweep label="Returns per day after the holidays" data={returns} unit="returns" level={45} />
    </div>
  );
}
