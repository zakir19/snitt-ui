import type { PieceMeta } from '../kit/meta.ts';
import { ConductorPunchPager } from './conductor-punch-pager.tsx';

export const meta: PieceMeta = {
  title: 'Conductor punch pager',
  summary: 'Page numbers are printed on a strip of tickets. The one you leave gets punched, the chad falls out, and the hole stays to show where you have been.',
  play: 'click',
  mood: 'loud',
  film: ['click:Page 2', 'wait:700', 'click:Page 4'],
  tags: ['pagination', 'pages', 'ticket', 'visited', 'navigation'],
  controls: { pages: { type: 'range', min: 3, max: 8, step: 1, value: 6, label: 'Pages' } },
  height: 230,
};

export default function Demo({ pages = 6 }: { pages?: number }) {
  return <ConductorPunchPager key={pages} pages={pages} />;
}
