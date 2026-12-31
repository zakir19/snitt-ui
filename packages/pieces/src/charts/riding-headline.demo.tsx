import type { PieceMeta } from '../kit/meta.ts';
import { RidingHeadline } from './riding-headline.tsx';

export const meta: PieceMeta = {
  title: 'Riding headline',
  summary: 'A headline lies level until you press, then each letter climbs to the height of the weeks it covers, so the sentence itself is the line.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'headline', 'line', 'type', 'story'],
  controls: { headline: { type: 'text', value: 'Returns have halved' } },
  height: 320,
};

const weeks = [12.2, 12.4, 12.3, 12.0, 11.5, 11.0, 10.4, 10.0, 9.9, 10.1, 10.2, 9.9, 9.4, 8.8, 8.1, 7.5, 7.1, 7.0, 6.8, 6.4, 6.1, 5.9].map((value, index) => ({ name: `Week ${index + 26}`, value }));

export default function Demo({ headline = 'Returns have halved' }: { headline?: string }) {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <RidingHeadline label="Share of orders sent back, weeks 26 to 47" data={weeks} unit="%">
        {headline}
      </RidingHeadline>
    </div>
  );
}
