import type { PieceMeta } from '../kit/meta.ts';
import { ShowWorking } from './show-working.tsx';

export const meta: PieceMeta = {
  title: 'Show your working',
  summary: 'Press a big statistic and it is worked out underneath in chalk, fact by fact, down to a double line and the same number again.',
  play: 'click',
  mood: 'quiet',
  tags: ['statistic', 'proof', 'number', 'landing page', 'disclosure'],
  height: 440,
};

const factors = [
  { fact: 'Coats sent in to be mended', value: '1 240' },
  { fact: 'How many we could save', value: '95 %', sign: '×' },
  { fact: 'Weight of one coat', value: '1.5 kg', sign: '×' },
];

export default function Demo() {
  return (
    <div style={{ minHeight: 400, width: 'min(100%, 420px)' }}>
      <ShowWorking value="1 767 kg" claim="of coats that did not become waste last year" factors={factors} />
    </div>
  );
}
