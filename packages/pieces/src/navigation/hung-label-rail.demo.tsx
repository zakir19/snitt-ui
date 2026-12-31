import type { PieceMeta } from '../kit/meta.ts';
import { HungLabelRail } from './hung-label-rail.tsx';

export const meta: PieceMeta = {
  title: 'Hung label rail',
  summary: 'Making a sidebar narrow lets each label swing down on a pin at its first letter and hang below its icon. Making it wide lifts them level again.',
  play: 'click',
  mood: 'loud',
  tags: ['sidebar', 'navigation', 'collapse', 'rail', 'menu'],
  film: ['click:Make it narrow', 'wait:1400', 'click:Make it wide'],
  height: 540,
};

const icon = (path: string) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

const items = [
  { label: 'Orders', href: '#orders', icon: icon('M3 6.5 10 3l7 3.5v7L10 17l-7-3.5zM3 6.5l7 3.5 7-3.5M10 10v7'), current: true },
  { label: 'Repairs', href: '#repairs', icon: icon('M5 3.5h10M5 16.5h10M6.5 3.5v13M13.5 3.5v13M6.5 7.5h7M6.5 10h7M6.5 12.5h7') },
  { label: 'Stock', href: '#stock', icon: icon('M3 16.5h14M4.5 16.5v-6h5v6M10.5 16.5v-11h5v11') },
  { label: 'People', href: '#people', icon: icon('M10 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c.4-3.2 2.8-5 6-5s5.6 1.8 6 5') },
];

export default function Demo() {
  return (
    <div style={{ height: 500 }}>
      <HungLabelRail aria-label="Shop" items={items} />
    </div>
  );
}
