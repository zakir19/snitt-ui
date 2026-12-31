import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { Scroller } from '../kit/scroller.tsx';
import { HorizonFold } from './horizon-fold.tsx';

export const meta: PieceMeta = {
  title: 'Horizon fold',
  summary: 'As you scroll, a tall area chart creases and folds its upper parts down in darker ink, until ten rows fit where one stood.',
  play: 'scroll',
  mood: 'quiet',
  tags: ['chart', 'area', 'horizon', 'small multiples', 'fold'],
  height: 420,
};

const shops = ['Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Lund', 'Umeå', 'Visby', 'Borås', 'Kiruna', 'Online'];
const data = shops.map((name, row) => {
  const size = [1, 0.82, 0.66, 0.6, 0.5, 0.56, 0.34, 0.4, 0.46, 0.9][row] ?? 0.5;
  return { name, values: Array.from({ length: 40 }, (_, week) => Math.round(size * (90 + noise(week / 4.5, row * 3 + 1) * 340 + noise(week / 1.6, row) * 60))) };
});

export default function Demo() {
  return (
    <Scroller label="Weekly orders by shop, scroll to fold the chart" height={380} style={{ maxWidth: 480, paddingInline: 4 }}>
      <HorizonFold label="Orders a week, last forty weeks" unit="orders" data={data} />
    </Scroller>
  );
}
