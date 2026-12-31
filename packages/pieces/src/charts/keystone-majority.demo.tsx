import type { PieceMeta } from '../kit/meta.ts';
import { KeystoneMajority } from './keystone-majority.tsx';

export const meta: PieceMeta = {
  title: 'Keystone majority',
  summary: 'Parties are blocks of an arch built from both sides, and it stands only when your coalition has the seats to close it.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'parliament', 'majority', 'arch', 'vote'],
  height: 480,
  film: ['click:Fell 22', 'wait:1200', 'click:Fell 22'],
};

const parties = [
  { name: 'Harbour', seats: 19 },
  { name: 'Valley', seats: 14 },
  { name: 'Fell', seats: 22 },
  { name: 'Forest', seats: 11 },
  { name: 'River', seats: 7 },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 440 }}>
      <KeystoneMajority label="Town council seats on the new repair workshop" parties={parties} defaultCoalition={['Harbour', 'Valley']} />
    </div>
  );
}
