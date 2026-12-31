import type { PieceMeta } from '../kit/meta.ts';
import { AirtightDrawers } from './airtight-drawers.tsx';

export const meta: PieceMeta = {
  title: 'Airtight drawers',
  summary: 'Push one drawer of an accordion shut and the air it traps nudges the next drawer out a little before it sinks back.',
  play: 'click',
  mood: 'quiet',
  tags: ['accordion', 'faq', 'drawer', 'disclosure', 'wood'],
  height: 420,
};

const drawers = [
  { title: 'Sizes and fit', content: 'Our shell jackets are cut to go over a fleece. Between two sizes, take the smaller one.' },
  { title: 'Care and washing', content: 'Wash at 30 degrees with liquid soap, then tumble dry to wake the coating.' },
  { title: 'Repairs', content: 'Send it in with the free label. Maja looks at every seam and zip within two days.' },
  { title: 'Returns', content: 'You have 60 days, also after you have worn it on a walk.' },
];

export default function Demo() {
  return <AirtightDrawers items={drawers} />;
}
