import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { SundialTimeline } from './sundial-timeline.tsx';

export const meta: PieceMeta = {
  title: 'Sundial timeline',
  summary: 'A shadow edge falls down a timeline as you scroll, and each marker casts a short shadow that swings round as the edge passes.',
  play: 'scroll',
  mood: 'loud',
  tags: ['timeline', 'scroll', 'sundial', 'shadow', 'history'],
  height: 420,
};

const day = [
  { when: '07:00', title: 'The vans are loaded', text: 'Aksel counts the parcels and locks the back doors.' },
  { when: '09:30', title: 'Shop opens', text: 'Noor turns the sign and puts the coffee on.' },
  { when: '12:00', title: 'Delivery from the mill', text: 'Twelve rolls of shell cloth, carried in by hand.' },
  { when: '14:15', title: 'Repairs go out', text: 'Maja sews the last zip and wraps the jackets.' },
  { when: '17:00', title: 'Stock count', text: 'Jonas walks the shelves and marks what is low.' },
  { when: '18:30', title: 'Lights off', text: 'The door is locked until morning.' },
];

export default function Demo() {
  return (
    <Scroller label="A day in the shop" height={388} style={{ maxWidth: 420, alignSelf: 'start' }}>
      <div style={{ paddingBlock: '120px 200px' }}>
        <SundialTimeline items={day} />
      </div>
    </Scroller>
  );
}
