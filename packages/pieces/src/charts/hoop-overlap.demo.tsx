import type { PieceMeta } from '../kit/meta.ts';
import { HoopOverlap } from './hoop-overlap.tsx';

export const meta: PieceMeta = {
  title: 'Hoop overlap',
  summary: 'Each dot is a customer and each product a hoop, and bringing a hoop into the ring makes the dots scurry into the overlap they belong to.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'venn', 'overlap', 'sets', 'customers'],
  height: 500,
  film: ['click:Tents'],
};

const groups = [
  { in: ['Jackets'], count: 24 },
  { in: ['Boots'], count: 17 },
  { in: ['Tents'], count: 9 },
  { in: ['Jackets', 'Boots'], count: 11 },
  { in: ['Jackets', 'Tents'], count: 6 },
  { in: ['Boots', 'Tents'], count: 4 },
  { in: ['Jackets', 'Boots', 'Tents'], count: 7 },
  { in: [], count: 8 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      <HoopOverlap label="What 86 customers bought this autumn" sets={['Jackets', 'Boots', 'Tents']} groups={groups} unit="customers" />
    </div>
  );
}
