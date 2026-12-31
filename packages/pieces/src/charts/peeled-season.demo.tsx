import { createRandom } from '../kit/random.ts';
import { Scroller } from '../kit/scroller.tsx';
import type { PieceMeta } from '../kit/meta.ts';
import { PeeledSeason } from './peeled-season.tsx';

export const meta: PieceMeta = {
  title: 'Peeled season',
  summary: 'Scrolling peels one jagged line into sheets for the trend, the weekly rhythm and what is left over, and scrolling back adds them up again.',
  play: 'scroll',
  mood: 'quiet',
  tags: ['chart', 'seasonality', 'decomposition', 'trend', 'scroll'],
  height: 400,
};

const chance = createRandom(7);
const weekly = [-22, -30, -18, -6, 16, 38, 22];
const orders = Array.from({ length: 56 }, (_, i) => Math.round(130 + i * 1.5 + (weekly[i % 7] ?? 0) + (chance() - 0.5) * 26 + (i === 33 ? 30 : 0)));

export default function Demo() {
  return (
    <Scroller label="Orders over eight weeks, taken apart" height={370} style={{ maxWidth: 440 }}>
      <PeeledSeason label="Orders per day over eight weeks" values={orders} unit="orders" />
    </Scroller>
  );
}
