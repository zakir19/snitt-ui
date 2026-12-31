import type { PieceMeta } from '../kit/meta.ts';
import { AgreeingSentence } from './agreeing-sentence.tsx';

export const meta: PieceMeta = {
  title: 'Agreeing sentence',
  summary: 'Change the count in an order sentence and the plural s hops off the verb and lands on the noun, while the words make room.',
  play: 'click',
  mood: 'quiet',
  tags: ['number', 'plural', 'sentence', 'grammar', 'inline'],
  controls: { noun: { type: 'text', value: 'jacket' }, rest: { type: 'text', value: 'on Friday.' } },
  height: 240,
};

export default function Demo({ noun = 'jacket', rest = 'on Friday.' }: { noun?: string; rest?: string }) {
  return <AgreeingSentence noun={noun} rest={rest} counts={[1, 3, 12]} />;
}
