import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { RunningStitch } from './running-stitch.tsx';

export const meta: PieceMeta = {
  title: 'Running stitch',
  summary: 'A needle sews a seam down the side of a list as you scroll and ties a knot at every step it passes.',
  play: 'scroll',
  mood: 'loud',
  tags: ['scroll', 'timeline', 'steps', 'textile', 'progress'],
  height: 380,
};

const steps = [
  ['You send it in', 'Free label, any post office, any jacket we ever made.'],
  ['We find the damage', 'Maja checks seams, zips and coating within two days.'],
  ['You say yes to the price', 'Nothing starts before you have seen what it costs.'],
  ['We repair it', 'With the same fabric where we still have it, and we keep twenty years of it.'],
  ['It comes home', 'Waterproof again, with a note about what was done.'],
];

export default function Demo() {
  return (
    <Scroller label="How a repair works" height={330} style={{ maxWidth: 420, paddingInline: 4 }}>
      <div style={{ paddingBlock: '180px 200px' }}>
        <RunningStitch
          items={steps.map(([title, text]) => (
            <div key={title}>
              <strong style={{ fontSize: 18 }}>{title}</strong>
              <p style={{ margin: '4px 0 0', color: 'var(--sp-quiet)' }}>{text}</p>
            </div>
          ))}
        />
      </div>
    </Scroller>
  );
}
