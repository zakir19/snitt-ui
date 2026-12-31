import type { PieceMeta } from '../kit/meta.ts';
import { PartingQuotes } from './parting-quotes.tsx';

export const meta: PieceMeta = {
  title: 'Parting quotes',
  summary: 'Two quote marks start pressed together and waddle apart step by step, unrolling the quotation between them like a banner.',
  play: 'load',
  mood: 'loud',
  tags: ['quote', 'testimonial', 'reveal', 'walk', 'banner'],
  controls: { quote: { type: 'text', value: 'I sent in a ten year old jacket and got it back ready for ten more.' } },
  height: 300,
};

export default function Demo({ quote = 'I sent in a ten year old jacket and got it back ready for ten more.' }: { quote?: string }) {
  return (
    <PartingQuotes key={quote} by="Noor Haddad, mountain guide">
      {quote}
    </PartingQuotes>
  );
}
