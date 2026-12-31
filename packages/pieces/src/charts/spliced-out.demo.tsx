import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { SplicedOut } from './spliced-out.tsx';

export const meta: PieceMeta = {
  title: 'Spliced out',
  summary: 'Two cuts mark an odd stretch, it lifts out, the ends join at a taped splice, and the average and the trend are worked again without it.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'line', 'outlier', 'trend', 'film'],
  height: 360,
};

// Visits in November, with four days when a crawler went through the shop.
const data = Array.from({ length: 30 }, (_, day) => ({
  name: `${day + 1} Nov`,
  value: Math.round(150 + day * 3 + noise(day / 2, 7) * 70 + (day >= 9 && day <= 13 ? [190, 330, 360, 300, 170][day - 9]! : 0)),
}));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <SplicedOut label="Visits per day in November" data={data} unit="visits" stretch={[9, 13]} />
    </div>
  );
}
