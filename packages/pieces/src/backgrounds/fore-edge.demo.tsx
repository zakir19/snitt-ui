import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { ForeEdge } from './fore-edge.tsx';

export const meta: PieceMeta = {
  title: 'Fore edge',
  summary: 'The gilt edge of a closed book fans open as you scroll, and a landscape painted on the slant of its pages slides into view.',
  play: 'scroll',
  mood: 'loud',
  tags: ['background', 'shader', 'book', 'scroll', 'painting'],
  height: 360,
  bleed: true,
};

export default function Demo() {
  return (
    <Scroller label="A field journal that fans open" height={360} style={{ borderRadius: 0 }}>
      <ForeEdge view={360} travel={640}>
        <strong style={{ display: 'block', fontSize: 22 }}>Field journal, 1998</strong>
        <span style={{ color: 'var(--sp-quiet)' }}>Where the first shell jacket was tested</span>
      </ForeEdge>
    </Scroller>
  );
}
